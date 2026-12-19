import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PasswordHasher, SignInService } from '@nestjs/authentication';
import { UsersService } from '../users/users.service.js';
import type { User } from '../users/user.entity.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly passwordHasher: PasswordHasher,
    private readonly signInService: SignInService,
  ) {}

  async register(dto: RegisterDto): Promise<User> {
    const passwordHash = await this.passwordHasher.hash(dto.password);
    const user = await this.users.createCustomer({
      email: dto.email,
      name: dto.name,
      passwordHash,
    });
    await this.signInService.signIn(user.id, { method: 'password' });
    return user;
  }

  async login(dto: LoginDto): Promise<User> {
    const found = await this.users.findCredentials(dto.email);
    const valid = await this.passwordHasher.verify(
      dto.password,
      found?.passwordHash,
    );
    if (!valid || !found)
      throw new UnauthorizedException('Invalid email or password');

    if (this.passwordHasher.needsRehash(found.passwordHash)) {
      await this.users.updatePasswordHash(
        found.id,
        await this.passwordHasher.hash(dto.password),
      );
    }
    await this.signInService.signIn(found.id, { method: 'password' });
    return (await this.users.findById(found.id)) as User;
  }

  async logout(): Promise<void> {
    if (!(await this.signInService.signOut()))
      throw new UnauthorizedException();
  }
}
