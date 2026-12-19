import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateLoyalty1797682200000 implements MigrationInterface {
  name = 'CreateLoyalty1797682200000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // The ledger row must describe the booking it belongs to: same owner, same points. The
    // reference needs a unique key on exactly these columns. A booking whose points are NULL
    // (not confirmed) matches no row, so a PENDING or CANCELLED booking can never earn points.
    // Once an entry points at the booking its points_awarded cannot be edited either.
    await queryRunner.query(
      'ALTER TABLE bookings ADD CONSTRAINT bookings_id_user_points_key UNIQUE (id, user_id, points_awarded)',
    );
    await queryRunner.query(`
      CREATE TABLE loyalty_entries (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL REFERENCES users (id),
        booking_id uuid NOT NULL,
        points integer NOT NULL CONSTRAINT loyalty_entries_points_check CHECK (points > 0),
        tier varchar(16) NOT NULL
          CONSTRAINT loyalty_entries_tier_check CHECK (tier IN ('STANDARD', 'PREMIUM', 'CORPORATE')),
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT loyalty_entries_booking_key UNIQUE (booking_id),
        CONSTRAINT loyalty_entries_booking_fkey FOREIGN KEY (booking_id, user_id, points)
          REFERENCES bookings (id, user_id, points_awarded)
      )
    `);
    await queryRunner.query(
      'CREATE INDEX loyalty_entries_user_idx ON loyalty_entries (user_id, created_at DESC, id DESC)',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE loyalty_entries');
    await queryRunner.query(
      'ALTER TABLE bookings DROP CONSTRAINT bookings_id_user_points_key',
    );
  }
}
