import { ValidateIf } from 'class-validator';

export const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/** Validates the field only when the client sent it; null is not accepted. */
export const WhenPresent = () => ValidateIf((_, value) => value !== undefined);

/** The fields a PATCH body actually carries (TypeORM rejects undefined values). */
export function definedOnly<T extends object>(dto: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(dto).filter(([, value]) => value !== undefined),
  ) as Partial<T>;
}
