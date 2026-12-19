import { ConflictException } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';

const UNIQUE_VIOLATION = '23505';
const EXCLUSION_VIOLATION = '23P01';

function sqlState(error: unknown): string | undefined {
  if (!(error instanceof QueryFailedError)) return undefined;
  return (error.driverError as { code?: string } | undefined)?.code;
}

/** Turns database constraint failures into 409 responses; rethrows anything else. */
export function rethrowCatalogConflict(
  error: unknown,
  duplicate: string,
): never {
  const code = sqlState(error);
  if (code === UNIQUE_VIOLATION) throw new ConflictException(duplicate);
  if (code === EXCLUSION_VIOLATION) {
    throw new ConflictException(
      'The slot overlaps another active slot of the same hall or trainer',
    );
  }
  throw error;
}
