import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PasswordHasher, SignInService } from '@nestjs/authentication';
import { UsersService } from '../users/users.service.js';
import type { User } from '../users/user.entity.js';
import { AccountSecurityService } from './account-security.service.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';
import { credentialsMetadata } from './session-auth.js';
import { TypeOrmSessionStore } from './typeorm-session.store.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly security: AccountSecurityService,
    private readonly passwordHasher: PasswordHasher,
    private readonly signInService: SignInService,
    private readonly sessionStore: TypeOrmSessionStore,
  ) {}

  /** The recovery key is returned here once and cannot be read again. */
  async register(
    dto: RegisterDto,
  ): Promise<{ user: User; recoveryKey: string }> {
    const created = await this.security.createAccount(dto);
    await this.signInService.signIn(created.user.id, {
      method: 'password',
      metadata: credentialsMetadata(created.user.credentialsVersion),
    });
    return created;
  }

  async login(dto: LoginDto): Promise<User> {
    const found = await this.users.findCredentials(dto.email);
    const valid = await this.passwordHasher.verify(
      dto.password,
      found?.passwordHash,
    );
    if (!valid || !found) throw invalidLogin();

    if (this.passwordHasher.needsRehash(found.passwordHash)) {
      await this.users.rehashPassword(
        found.id,
        found.passwordHash,
        await this.passwordHasher.hash(dto.password),
      );
    }
    // The password was valid when it was checked. A reset or a password change that committed
    // since makes this login outdated: refuse it before signing in, so it neither sets a cookie
    // nor ends the session this browser already holds.
    if (!(await this.isCurrent(found))) throw invalidLogin();
    const issued = await this.signInService.signIn(found.id, {
      method: 'password',
      metadata: credentialsMetadata(found.credentialsVersion),
    });
    // The same check once more for a change that committed while the session was being created.
    // Such a session carries an outdated version and is useless already (every request refuses
    // it); it is deleted here and the controller drops the cookie that signIn put on the response.
    if (!(await this.isCurrent(found))) {
      await this.sessionStore.deleteSession(issued.session.id);
      throw invalidLogin();
    }
    return (await this.users.findById(found.id)) as User;
  }

  private isCurrent(found: User): Promise<boolean> {
    return this.users.hasCredentialsVersion(found.id, found.credentialsVersion);
  }

  async logout(): Promise<void> {
    if (!(await this.signInService.signOut()))
      throw new UnauthorizedException();
  }
}

const invalidLogin = () =>
  new UnauthorizedException('Invalid email or password');
