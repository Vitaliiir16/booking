import type { MigrationInterface, QueryRunner } from 'typeorm';

const SPORT_LIST =
  "'FOOTBALL', 'BASKETBALL', 'TENNIS', 'YOGA', 'FITNESS', 'SWIMMING'";

export class CreateCatalog1797681800000 implements MigrationInterface {
  name = 'CreateCatalog1797681800000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE sports_centers (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name varchar(100) NOT NULL,
        address varchar(200) NOT NULL,
        active boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      'CREATE UNIQUE INDEX sports_centers_name_key ON sports_centers (lower(name))',
    );

    await queryRunner.query(`
      CREATE TABLE halls (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        center_id uuid NOT NULL REFERENCES sports_centers (id),
        name varchar(100) NOT NULL,
        sport varchar(16) NOT NULL
          CONSTRAINT halls_sport_check CHECK (sport IN (${SPORT_LIST})),
        active boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      'CREATE UNIQUE INDEX halls_center_name_key ON halls (center_id, lower(name))',
    );

    await queryRunner.query(`
      CREATE TABLE trainers (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name varchar(100) NOT NULL,
        bio text NOT NULL DEFAULT '',
        sports text[] NOT NULL DEFAULT '{}'
          CONSTRAINT trainers_sports_check CHECK (sports <@ ARRAY[${SPORT_LIST}]),
        active boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      'CREATE UNIQUE INDEX trainers_name_key ON trainers (lower(name))',
    );

    await queryRunner.query(`
      CREATE TABLE sections (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        hall_id uuid NOT NULL REFERENCES halls (id),
        trainer_id uuid NOT NULL REFERENCES trainers (id),
        name varchar(100) NOT NULL,
        description text NOT NULL DEFAULT '',
        sport varchar(16) NOT NULL
          CONSTRAINT sections_sport_check CHECK (sport IN (${SPORT_LIST})),
        level varchar(16) NOT NULL
          CONSTRAINT sections_level_check CHECK (level IN ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')),
        age_category varchar(16) NOT NULL
          CONSTRAINT sections_age_check CHECK (age_category IN ('KIDS', 'TEENS', 'ADULTS', 'SENIORS')),
        active boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      'CREATE UNIQUE INDEX sections_hall_name_key ON sections (hall_id, lower(name))',
    );
    await queryRunner.query(
      'CREATE INDEX sections_sport_idx ON sections (sport)',
    );

    // A slot without section is a rental of the whole hall (capacity 1, no trainer).
    // The exclusion constraints make overlapping active slots impossible even for
    // concurrent inserts, which a check in application code cannot guarantee.
    await queryRunner.query(`
      CREATE TABLE schedule_slots (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        hall_id uuid NOT NULL REFERENCES halls (id),
        section_id uuid REFERENCES sections (id),
        trainer_id uuid REFERENCES trainers (id),
        starts_at timestamptz NOT NULL,
        ends_at timestamptz NOT NULL,
        capacity integer NOT NULL
          CONSTRAINT slots_capacity_check CHECK (capacity >= 1),
        price_minor integer NOT NULL
          CONSTRAINT slots_price_check CHECK (price_minor >= 0),
        active boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT slots_time_check CHECK (ends_at > starts_at),
        CONSTRAINT slots_hall_rental_check CHECK (
          section_id IS NOT NULL OR (capacity = 1 AND trainer_id IS NULL)
        ),
        CONSTRAINT slots_hall_no_overlap EXCLUDE USING gist (
          hall_id WITH =, tstzrange(starts_at, ends_at) WITH &&
        ) WHERE (active),
        CONSTRAINT slots_trainer_no_overlap EXCLUDE USING gist (
          trainer_id WITH =, tstzrange(starts_at, ends_at) WITH &&
        ) WHERE (active)
      )
    `);
    await queryRunner.query(
      'CREATE INDEX schedule_slots_starts_at_idx ON schedule_slots (starts_at)',
    );
    await queryRunner.query(
      'CREATE INDEX schedule_slots_section_idx ON schedule_slots (section_id)',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE schedule_slots');
    await queryRunner.query('DROP TABLE sections');
    await queryRunner.query('DROP TABLE trainers');
    await queryRunner.query('DROP TABLE halls');
    await queryRunner.query('DROP TABLE sports_centers');
  }
}
