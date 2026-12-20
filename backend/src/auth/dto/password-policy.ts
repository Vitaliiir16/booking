import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsString,
  Length,
  Matches,
  MaxLength,
  ValidateBy,
} from 'class-validator';
import { canonicalRecoveryKey } from '../recovery-key.js';

/** The one password rule of the application: register, reset and change use it. */
const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 128;

/** The hasher refuses more than 4 KiB after NFKC normalisation, which can lengthen some characters. */
const HASHABLE_BYTES = 4096;
const IsHashable = () =>
  ValidateBy({
    name: 'isHashable',
    validator: {
      validate: (value: unknown) =>
        typeof value === 'string' &&
        Buffer.byteLength(value.normalize('NFKC'), 'utf8') <= HASHABLE_BYTES,
      defaultMessage: () => 'password contains too much text to be stored',
    },
  });

export const NewPassword = () =>
  applyDecorators(
    IsString(),
    Length(PASSWORD_MIN_LENGTH, PASSWORD_MAX_LENGTH, {
      message: `password must be between ${PASSWORD_MIN_LENGTH} and ${PASSWORD_MAX_LENGTH} characters`,
    }),
    IsHashable(),
  );

/** Entered passwords are only bounded: the check against the stored hash decides. */
export const EnteredPassword = () =>
  applyDecorators(IsString(), Length(1, PASSWORD_MAX_LENGTH));

/** Trimmed and lower-cased, so the limit counter and the account lookup see the same address. */
export const NormalisedEmail = () =>
  applyDecorators(
    Transform(({ value }) =>
      typeof value === 'string' ? value.trim().toLowerCase() : value,
    ),
    IsEmail(),
    MaxLength(254),
  );

/**
 * A recovery key as a person types or pastes it. It is turned into its canonical form here, so
 * a malformed key is a 400 that does not depend on the account and never reaches the hash.
 */
export const RecoveryKeyInput = () =>
  applyDecorators(
    Transform(({ value }) => canonicalRecoveryKey(value) ?? value),
    IsString(),
    Matches(/^[0-9A-F]{32}$/, {
      message: 'recoveryKey must be 32 hexadecimal characters',
    }),
  );
