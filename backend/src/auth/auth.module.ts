import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from '../users/users.module.js';
import { AdminPolicy } from './admin.policy.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { SessionAuth } from './session-auth.js';
import { SessionRow } from './session.entity.js';
import { TypeOrmSessionStore } from './typeorm-session.store.js';

@Module({
  imports: [TypeOrmModule.forFeature([SessionRow]), UsersModule],
  controllers: [AuthController],
  providers: [AuthService, SessionAuth, TypeOrmSessionStore, AdminPolicy],
})
export class AuthModule {}
