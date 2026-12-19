import type { MigrationInterface, QueryRunner } from 'typeorm';

export class BindBookingPassToOwner1797682100000 implements MigrationInterface {
  name = 'BindBookingPassToOwner1797682100000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // A booking can only be paid with a pass of the same user. With MATCH SIMPLE the check
    // is skipped while membership_id is NULL, so bookings without a pass are not affected.
    await queryRunner.query(
      'ALTER TABLE memberships ADD CONSTRAINT memberships_id_user_key UNIQUE (id, user_id)',
    );
    await queryRunner.query(`
      ALTER TABLE bookings
        DROP CONSTRAINT bookings_membership_id_fkey,
        ADD CONSTRAINT bookings_membership_owner_fkey FOREIGN KEY (membership_id, user_id)
          REFERENCES memberships (id, user_id)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE bookings
        DROP CONSTRAINT bookings_membership_owner_fkey,
        ADD CONSTRAINT bookings_membership_id_fkey FOREIGN KEY (membership_id) REFERENCES memberships (id)
    `);
    await queryRunner.query(
      'ALTER TABLE memberships DROP CONSTRAINT memberships_id_user_key',
    );
  }
}
