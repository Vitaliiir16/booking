import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PasswordHasher, SignInService } from '@nestjs/authentication';
import { DataSource, EntityManager } from 'typeorm';
import { lockUser } from '../users/lock-user.js';
import { User } from '../users/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { AttemptLimiter } from './attempt-limiter.js';
import type {
  ChangePasswordDto,
  ResetPasswordDto,
} from './dto/account-security.dto.js';
import { generateRecoveryKey } from './recovery-key.js';
import { SessionRow } from './session.entity.js';

/**
 * One budget per user for every action that asks for the current password (change password and
 * a new recovery key), so the two endpoints cannot be used to guess it twice as often.
 */
const CURRENT_PASSWORD_CHECKS = 'current-password';

interface IssuedKey {
  recoveryKey: string;
  keyHash: string;
}

/**
 * Registration with its recovery key, password reset, password change and recovery key
 * generation. Every operation that changes the password, the key or the sessions takes the
 * user row lock first (the same first lock as checkout) and re-checks under it. Hashing, the
 * expensive part, happens before the lock whenever the result does not depend on it.
 */
@Injectable()
export class AccountSecurityService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly users: UsersService,
    private readonly passwordHasher: PasswordHasher,
    private readonly limiter: AttemptLimiter,
    private readonly signInService: SignInService,
  ) {}

  /** The account and its first key are stored together or not at all. */
  async createAccount(input: {
    email: string;
    name: string;
    password: string;
  }): Promise<{ user: User; recoveryKey: string }> {
    const [passwordHash, key] = await Promise.all([
      this.passwordHasher.hash(input.password),
      this.issueKey(),
    ]);
    const user = await this.dataSource.transaction(async (manager) => {
      const created = await this.users.createCustomer(
        { email: input.email, name: input.name, passwordHash },
        manager,
      );
      await this.storeKey(manager, created.id, key.keyHash);
      return created;
    });
    return { user, recoveryKey: key.recoveryKey };
  }

  /**
   * Sets a new password with the recovery key and replaces the key. Every failure (unknown
   * e-mail, wrong key, a key of another account, an account without a key, a key that was
   * already replaced) is the same answer after the same amount of hashing, and changes nothing.
   */
  async resetPassword(dto: ResetPasswordDto, address: string): Promise<string> {
    await this.limiter.consumeForAccount('reset', dto.email);
    await this.limiter.consumeForSource('reset', address);

    const newPasswordHash = await this.passwordHasher.hash(dto.newPassword);
    const userId = await this.users.findIdByEmail(dto.email);
    if (!userId) {
      await this.passwordHasher.verify(dto.recoveryKey, undefined);
      throw invalidRecovery();
    }

    return this.dataSource.transaction(async (manager) => {
      await lockUser(manager, userId);
      const storedHash = await this.keyHashOf(manager, userId);
      const matches = await this.passwordHasher.verify(
        dto.recoveryKey,
        storedHash,
      );
      if (!storedHash || !matches) throw invalidRecovery();

      // Only now, for an account whose key matched: a hash of the new key for found accounts
      // alone would show from the response time that the account exists.
      const next = await this.issueKey();
      await this.replaceCredentials(manager, userId, newPasswordHash);
      await this.storeKey(manager, userId, next.keyHash);
      return next.recoveryKey;
    });
  }

  /**
   * Changes the password of the signed-in user and ends every session of the account, this
   * browser's included. Profile, bookings, payments, passes, points and the recovery key
   * are not touched.
   */
  async changePassword(user: User, dto: ChangePasswordDto): Promise<void> {
    await this.limiter.consumeForAccount(CURRENT_PASSWORD_CHECKS, user.id);
    await this.requireCurrentPassword(user, dto.currentPassword);
    if (sameSecret(dto.currentPassword, dto.newPassword)) {
      throw new BadRequestException(
        'The new password must be different from the current one',
      );
    }
    const newPasswordHash = await this.passwordHasher.hash(dto.newPassword);

    await this.dataSource.transaction(async (manager) => {
      await this.lockSignedInUser(manager, user);
      await this.replaceCredentials(manager, user.id, newPasswordHash);
    });
    // The rows are gone already; this clears the cookie of this browser.
    await this.signInService.signOut();
  }

  /** Creates the first key or replaces the existing one. Sessions stay as they are. */
  async regenerateKey(
    user: User,
    currentPassword: string,
  ): Promise<{ recoveryKey: string; createdAt: Date }> {
    await this.limiter.consumeForAccount(CURRENT_PASSWORD_CHECKS, user.id);
    await this.requireCurrentPassword(user, currentPassword);
    const next = await this.issueKey();

    const createdAt = await this.dataSource.transaction(async (manager) => {
      await this.lockSignedInUser(manager, user);
      return this.storeKey(manager, user.id, next.keyHash);
    });
    return { recoveryKey: next.recoveryKey, createdAt };
  }

  async keyStatus(
    userId: string,
  ): Promise<{ exists: boolean; createdAt: Date | null }> {
    const rows = await this.dataSource.query<{ createdAt: Date }[]>(
      'SELECT created_at AS "createdAt" FROM recovery_keys WHERE user_id = $1',
      [userId],
    );
    return { exists: rows.length > 0, createdAt: rows[0]?.createdAt ?? null };
  }

  private async issueKey(): Promise<IssuedKey> {
    const { shown, hashInput } = generateRecoveryKey();
    return {
      recoveryKey: shown,
      keyHash: await this.passwordHasher.hash(hashInput),
    };
  }

  /** 401 when the session's credentials are outdated, 403 for a wrong password. */
  private async requireCurrentPassword(
    user: User,
    password: string,
  ): Promise<void> {
    const found = await this.users.findCredentialsById(user.id);
    if (!found || found.credentialsVersion !== user.credentialsVersion)
      throw new UnauthorizedException();
    if (!(await this.passwordHasher.verify(password, found.passwordHash)))
      throw new ForbiddenException('Current password is incorrect');
  }

  /**
   * A password change or reset that committed after this request was authenticated has ended
   * the session this request came with: it must not change anything any more.
   */
  private async lockSignedInUser(
    manager: EntityManager,
    user: User,
  ): Promise<void> {
    const locked = await lockUser(manager, user.id);
    if (locked.credentialsVersion !== user.credentialsVersion)
      throw new UnauthorizedException();
  }

  private async replaceCredentials(
    manager: EntityManager,
    userId: string,
    passwordHash: string,
  ): Promise<void> {
    await manager.update(
      User,
      { id: userId },
      {
        passwordHash,
        credentialsVersion: () => 'credentials_version + 1',
      },
    );
    await manager.delete(SessionRow, { userId });
  }

  private async keyHashOf(
    manager: EntityManager,
    userId: string,
  ): Promise<string | undefined> {
    const rows = await manager.query<{ keyHash: string }[]>(
      'SELECT key_hash AS "keyHash" FROM recovery_keys WHERE user_id = $1',
      [userId],
    );
    return rows[0]?.keyHash;
  }

  /** The row is replaced, never added to: replacing is what retires the previous key. */
  private async storeKey(
    manager: EntityManager,
    userId: string,
    keyHash: string,
  ): Promise<Date> {
    const rows = await manager.query<{ createdAt: Date }[]>(
      `INSERT INTO recovery_keys (user_id, key_hash) VALUES ($1, $2)
       ON CONFLICT (user_id) DO UPDATE SET key_hash = EXCLUDED.key_hash, created_at = now()
       RETURNING created_at AS "createdAt"`,
      [userId, keyHash],
    );
    return rows[0].createdAt;
  }
}

const invalidRecovery = () =>
  new UnauthorizedException('Invalid email or recovery key');

/** The password hasher compares NFKC-normalised text, so two spellings of one password are equal. */
function sameSecret(a: string, b: string): boolean {
  return a.normalize('NFKC') === b.normalize('NFKC');
}
