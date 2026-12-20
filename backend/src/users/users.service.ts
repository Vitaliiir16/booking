import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, QueryFailedError, Repository } from 'typeorm';
import { containsPattern } from '../common/search.js';
import {
  USER_PAGE_SIZE,
  type AdminUsersQueryDto,
} from './dto/admin-users-query.dto.js';
import { lockUser } from './lock-user.js';
import type { LoyaltyTier } from './user-enums.js';
import type { AvatarMime } from './avatar.js';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';
import { User } from './user.entity.js';

const UNIQUE_VIOLATION = '23505';

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string } | undefined)?.code ===
      UNIQUE_VIOLATION
  );
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  findById(id: string): Promise<User | null> {
    return this.users.findOneBy({ id });
  }

  /** The account with its password hash; the e-mail is matched the way the unique index sees it. */
  findCredentials(email: string): Promise<User | null> {
    return this.users
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('lower(user.email) = :email', { email: email.toLowerCase() })
      .getOne();
  }

  findCredentialsById(id: string): Promise<User | null> {
    return this.users
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.id = :id', { id })
      .getOne();
  }

  async findIdByEmail(email: string): Promise<string | null> {
    const found = await this.users
      .createQueryBuilder('user')
      .select('user.id', 'id')
      .where('lower(user.email) = :email', { email: email.toLowerCase() })
      .getRawOne<{ id: string }>();
    return found?.id ?? null;
  }

  /**
   * True while the user's credentials are still the version a new session was created with.
   * FOR SHARE waits for a password change or reset that holds the user lock, so after "true"
   * every later change bumps the version and ends the session on its next request.
   */
  async hasCredentialsVersion(id: string, version: number): Promise<boolean> {
    const rows = await this.users.query<{ credentialsVersion: number }[]>(
      `SELECT credentials_version AS "credentialsVersion" FROM users WHERE id = $1 FOR SHARE`,
      [id],
    );
    return rows[0]?.credentialsVersion === version;
  }

  /** One page of users for the admin list, newest account first. */
  async search(
    query: AdminUsersQueryDto,
  ): Promise<{ items: User[]; total: number }> {
    const builder = this.users.createQueryBuilder('user');
    if (query.search)
      builder.andWhere(
        '(user.name ILIKE :pattern OR user.email ILIKE :pattern)',
        {
          pattern: containsPattern(query.search),
        },
      );
    if (query.role) builder.andWhere('user.role = :role', { role: query.role });
    if (query.tier)
      builder.andWhere('user.loyaltyTier = :tier', { tier: query.tier });
    const [items, total] = await builder
      .orderBy('user.createdAt', 'DESC')
      .addOrderBy('user.id', 'DESC')
      .skip(query.offset ?? 0)
      .take(USER_PAGE_SIZE)
      .getManyAndCount();
    return { items, total };
  }

  /** Pass the registration's transaction so the account and its recovery key are created together. */
  async createCustomer(
    input: { email: string; name: string; passwordHash: string },
    manager: EntityManager = this.users.manager,
  ): Promise<User> {
    const users = manager.getRepository(User);
    try {
      const inserted = await users.insert({ ...input, role: 'CUSTOMER' });
      return await users.findOneByOrFail({
        id: inserted.identifiers[0].id,
      });
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException('Email is already registered');
      throw error;
    }
  }

  /**
   * Stores a stronger hash of the same password after a login. It only replaces the exact hash
   * that was verified, so a password changed or reset in the meantime is never overwritten.
   * It does not touch the credentials version: the password itself did not change.
   */
  async rehashPassword(
    id: string,
    verifiedHash: string,
    newHash: string,
  ): Promise<void> {
    await this.users.update(
      { id, passwordHash: verifiedHash },
      { passwordHash: newHash },
    );
  }

  async updateProfile(id: string, changes: UpdateProfileDto): Promise<User> {
    const defined = Object.fromEntries(
      Object.entries(changes).filter(([, value]) => value !== undefined),
    );
    if (Object.keys(defined).length > 0) {
      try {
        const result = await this.users.update({ id }, defined);
        if (!result.affected) throw new NotFoundException('User not found');
      } catch (error) {
        if (isUniqueViolation(error))
          throw new ConflictException('Email is already registered');
        throw error;
      }
    }
    return this.users.findOneByOrFail({ id });
  }

  /**
   * Admin assigns a card. Takes the same user lock as checkout, so a checkout in progress
   * finishes with the old card first and the next one uses the new card. Bookings that are
   * already confirmed keep the price and points they were confirmed with.
   */
  setLoyaltyTier(id: string, loyaltyTier: LoyaltyTier): Promise<User> {
    return this.users.manager.transaction(async (manager) => {
      await lockUser(manager, id);
      await manager.update(User, { id }, { loyaltyTier });
      return manager.findOneByOrFail(User, { id });
    });
  }

  async setAvatar(id: string, avatar: Buffer, mime: AvatarMime): Promise<void> {
    await this.users.update({ id }, { avatar, avatarMime: mime });
  }

  getAvatar(id: string): Promise<User | null> {
    return this.users
      .createQueryBuilder('user')
      .addSelect('user.avatar')
      .where('user.id = :id', { id })
      .getOne();
  }
}
