import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  SessionCookieProvider,
  type SessionRecord,
} from '@nestjs/authentication';
import { UsersService } from '../users/users.service.js';
import type { User } from '../users/user.entity.js';

/** What a new session stores about the credentials it was created with. */
export function credentialsMetadata(version: number): { cv: number } {
  return { cv: version };
}

/**
 * A session works only while the version it stored equals the user's current credentials
 * version, which every password change and reset increases. A session created before this
 * rule existed has no stored version and counts as version 0: it stays valid until the first
 * password change or reset of its account, which also deletes it. Anything else that does not
 * match is refused, and the base class deletes the row.
 */
@Injectable()
export class SessionAuth extends SessionCookieProvider<User> {
  constructor(
    private readonly users: UsersService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  protected async validate(session: SessionRecord): Promise<User | null> {
    const user = await this.users.findById(session.userId);
    if (!user) return null;
    const stored = session.metadata?.cv ?? 0;
    return stored === user.credentialsVersion ? user : null;
  }
}
