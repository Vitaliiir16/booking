import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateUsersAndSessions1797681700000 implements MigrationInterface {
  name = 'CreateUsersAndSessions1797681700000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE users (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        email varchar(254) NOT NULL,
        password_hash text NOT NULL,
        role varchar(16) NOT NULL DEFAULT 'CUSTOMER'
          CONSTRAINT users_role_check CHECK (role IN ('CUSTOMER', 'ADMIN')),
        name varchar(100) NOT NULL,
        phone varchar(20),
        avatar bytea
          CONSTRAINT users_avatar_size_check CHECK (octet_length(avatar) <= 1048576),
        avatar_mime varchar(32)
          CONSTRAINT users_avatar_mime_check CHECK (avatar_mime IN ('image/png', 'image/jpeg', 'image/webp')),
        preferred_sports text[] NOT NULL DEFAULT '{}'
          CONSTRAINT users_sports_check CHECK (
            preferred_sports <@ ARRAY['FOOTBALL', 'BASKETBALL', 'TENNIS', 'YOGA', 'FITNESS', 'SWIMMING']
          ),
        loyalty_tier varchar(16) NOT NULL DEFAULT 'STANDARD'
          CONSTRAINT users_tier_check CHECK (loyalty_tier IN ('STANDARD', 'PREMIUM', 'CORPORATE')),
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT users_avatar_pair_check CHECK ((avatar IS NULL) = (avatar_mime IS NULL))
      )
    `);
    await queryRunner.query(
      'CREATE UNIQUE INDEX users_email_key ON users (lower(email))',
    );
    await queryRunner.query(`
      CREATE TABLE sessions (
        id text PRIMARY KEY,
        user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
        created_at timestamptz NOT NULL,
        expires_at timestamptz NOT NULL,
        last_active_at timestamptz NOT NULL,
        mfa varchar(16),
        metadata jsonb
      )
    `);
    await queryRunner.query(
      'CREATE INDEX sessions_user_id_idx ON sessions (user_id)',
    );
    await queryRunner.query(
      'CREATE INDEX sessions_expires_at_idx ON sessions (expires_at)',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE sessions');
    await queryRunner.query('DROP TABLE users');
  }
}
