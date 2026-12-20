import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { ThrottlerStorage } from '@nestjs/throttler';
import { readEnvironment } from '../config/environment.js';

const WINDOW_MS = 15 * 60_000;

/**
 * Limits the attempts of the expensive password and recovery key operations (each costs one to
 * three scrypt derivations). It uses the throttler's in-memory storage with a sliding window:
 * a refused attempt is not counted, so waiting is enough. The counters live in the memory of
 * this backend process only, so a restart clears them and several instances would not share them.
 */
@Injectable()
export class AttemptLimiter {
  private readonly accountLimit = readEnvironment(process.env)
    .recoveryRateLimit;

  constructor(
    @Inject(ThrottlerStorage) private readonly storage: ThrottlerStorage,
  ) {}

  /** Attempts per account (a normalised e-mail or a user id) in the window. */
  consumeForAccount(scope: string, account: string): Promise<void> {
    return this.consume(scope, account, this.accountLimit);
  }

  /** Attempts per source address in the window: twice the account limit, so one shared address (a school, an office) is not blocked by one person. */
  consumeForSource(scope: string, address: string): Promise<void> {
    return this.consume(`${scope}-ip`, address, this.accountLimit * 2);
  }

  private async consume(
    scope: string,
    subject: string,
    limit: number,
  ): Promise<void> {
    // The scope is a prefix of the key; no block duration: the sliding window alone decides.
    const record = await this.storage.increment(
      `limiter:${scope}:${subject}`,
      WINDOW_MS,
      limit,
      0,
      scope,
    );
    if (record.isBlocked) {
      const minutes = Math.max(1, Math.ceil(record.timeToBlockExpire / 60));
      throw new HttpException(
        `Too many attempts. Try again in about ${minutes} minute${minutes === 1 ? '' : 's'}`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }
}
