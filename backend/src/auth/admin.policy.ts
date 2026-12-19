import { Policy } from '@nestjs/authorization';
import type { User } from '../users/user.entity.js';

@Policy()
export class AdminPolicy {
  manage(user: User | null): boolean {
    return user?.role === 'ADMIN';
  }
}
