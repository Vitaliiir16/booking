import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAccountSecurity1797682400000 implements MigrationInterface {
  name = 'CreateAccountSecurity1797682400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // A constant default: no table rewrite, no existing value changes. Every password change or
    // reset adds one, and a session only works while its stored number equals the user's.
    await queryRunner.query(`
      ALTER TABLE users
        ADD COLUMN credentials_version integer NOT NULL DEFAULT 0
          CONSTRAINT users_credentials_version_check CHECK (credentials_version >= 0)
    `);
    // At most one key per user (the primary key). The key itself is never stored: only its hash.
    // Replacing the row is what retires the old key. Starts empty: nobody gets a hidden key.
    await queryRunner.query(`
      CREATE TABLE recovery_keys (
        user_id uuid PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
        key_hash text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE recovery_keys');
    await queryRunner.query(
      'ALTER TABLE users DROP COLUMN credentials_version',
    );
  }
}
