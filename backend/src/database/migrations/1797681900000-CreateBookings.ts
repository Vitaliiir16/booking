import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateBookings1797681900000 implements MigrationInterface {
  name = 'CreateBookings1797681900000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // The CHECK constraints keep the status and its timestamps consistent even if
    // a row is written outside the State classes.
    await queryRunner.query(`
      CREATE TABLE bookings (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL REFERENCES users (id),
        slot_id uuid NOT NULL REFERENCES schedule_slots (id),
        status varchar(16) NOT NULL DEFAULT 'PENDING'
          CONSTRAINT bookings_status_check CHECK (status IN ('PENDING', 'CONFIRMED', 'CANCELLED')),
        cancel_reason varchar(16)
          CONSTRAINT bookings_cancel_reason_check CHECK (cancel_reason IN ('USER', 'EXPIRED')),
        created_at timestamptz NOT NULL DEFAULT now(),
        confirmed_at timestamptz,
        cancelled_at timestamptz,
        CONSTRAINT bookings_confirmed_check CHECK ((status = 'CONFIRMED') = (confirmed_at IS NOT NULL)),
        CONSTRAINT bookings_cancelled_check CHECK (
          (status = 'CANCELLED') = (cancelled_at IS NOT NULL AND cancel_reason IS NOT NULL)
          AND (status = 'CANCELLED' OR (cancelled_at IS NULL AND cancel_reason IS NULL))
        )
      )
    `);
    // One live booking per user and slot; a cancelled one does not block booking again.
    await queryRunner.query(`
      CREATE UNIQUE INDEX bookings_user_slot_live_key
        ON bookings (user_id, slot_id) WHERE status <> 'CANCELLED'
    `);
    await queryRunner.query(
      `CREATE INDEX bookings_slot_confirmed_idx ON bookings (slot_id) WHERE status = 'CONFIRMED'`,
    );
    await queryRunner.query(
      `CREATE INDEX bookings_slot_pending_idx ON bookings (slot_id) WHERE status = 'PENDING'`,
    );
    await queryRunner.query(
      'CREATE INDEX bookings_user_created_idx ON bookings (user_id, created_at DESC, id)',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE bookings');
  }
}
