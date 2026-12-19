import type { MigrationInterface, QueryRunner } from 'typeorm';

const SPORT_LIST =
  "'FOOTBALL', 'BASKETBALL', 'TENNIS', 'YOGA', 'FITNESS', 'SWIMMING'";

export class CreateNotificationsAndPromotions1797682300000 implements MigrationInterface {
  name = 'CreateNotificationsAndPromotions1797682300000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // UNIQUE (user_id, event_key) is what keeps a repeated checkout, scheduler run or restart
    // from creating the same notification twice.
    await queryRunner.query(`
      CREATE TABLE notifications (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL REFERENCES users (id),
        type varchar(24) NOT NULL
          CONSTRAINT notifications_type_check CHECK (
            type IN ('BOOKING_CONFIRMED', 'BONUS_AWARDED', 'REMINDER', 'NEW_SECTION', 'PROMOTION')),
        title varchar(160) NOT NULL,
        message text NOT NULL,
        link varchar(200),
        event_key varchar(100) NOT NULL,
        read_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT notifications_event_key UNIQUE (user_id, event_key)
      )
    `);
    await queryRunner.query(
      'CREATE INDEX notifications_user_idx ON notifications (user_id, created_at DESC, id DESC)',
    );
    await queryRunner.query(
      'CREATE INDEX notifications_unread_idx ON notifications (user_id) WHERE read_at IS NULL',
    );

    // A promotion is only informational: it never touches a price. It is announced once
    // (published_at), and an administrator can switch it off (active) at any time.
    await queryRunner.query(`
      CREATE TABLE promotions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        title varchar(120) NOT NULL,
        description text NOT NULL DEFAULT '',
        sport varchar(16)
          CONSTRAINT promotions_sport_check CHECK (sport IN (${SPORT_LIST})),
        starts_at timestamptz NOT NULL,
        ends_at timestamptz NOT NULL,
        active boolean NOT NULL DEFAULT true,
        published_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT promotions_period_check CHECK (ends_at > starts_at)
      )
    `);
    await queryRunner.query(
      'CREATE INDEX promotions_offers_idx ON promotions (ends_at) WHERE active AND published_at IS NOT NULL',
    );

    // Existing sections were never announced: NULL means "not announced yet".
    await queryRunner.query(
      'ALTER TABLE sections ADD COLUMN published_at timestamptz',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE sections DROP COLUMN published_at');
    await queryRunner.query('DROP TABLE promotions');
    await queryRunner.query('DROP TABLE notifications');
  }
}
