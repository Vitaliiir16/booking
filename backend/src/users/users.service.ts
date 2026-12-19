import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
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

  findCredentials(email: string): Promise<User | null> {
    return this.users
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('lower(user.email) = :email', { email: email.toLowerCase() })
      .getOne();
  }

  list(): Promise<User[]> {
    return this.users.find({ order: { createdAt: 'ASC' } });
  }

  async createCustomer(input: {
    email: string;
    name: string;
    passwordHash: string;
  }): Promise<User> {
    try {
      const inserted = await this.users.insert({ ...input, role: 'CUSTOMER' });
      return await this.users.findOneByOrFail({
        id: inserted.identifiers[0].id,
      });
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException('Email is already registered');
      throw error;
    }
  }

  updatePasswordHash(id: string, passwordHash: string): Promise<unknown> {
    return this.users.update({ id }, { passwordHash });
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
