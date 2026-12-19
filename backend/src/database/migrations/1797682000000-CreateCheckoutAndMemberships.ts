import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCheckoutAndMemberships1797682000000 implements MigrationInterface {
  name = 'CreateCheckoutAndMemberships1797682000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // Before checkout existed a CONFIRMED booking carried no price or funding. The new
    // CHECK constraints must not be weakened to accept such rows, so stop with a clear message.
    const [{ count }] = await queryRunner.manager.query<{ count: number }[]>(
      `SELECT count(*)::int AS count FROM bookings WHERE status = 'CONFIRMED'`,
    );
    if (count > 0) {
      throw new Error(
        `${count} CONFIRMED booking(s) have no price or funding (created before checkout). ` +
          'Cancel or remove them first, then run the migration again.',
      );
    }

    await queryRunner.query(`
      CREATE TABLE membership_plans (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name varchar(100) NOT NULL,
        type varchar(16) NOT NULL
          CONSTRAINT membership_plans_type_check CHECK (type IN ('SINGLE', 'MONTHLY', 'CORPORATE')),
        price_minor integer NOT NULL CONSTRAINT membership_plans_price_check CHECK (price_minor > 0),
        valid_days integer NOT NULL CONSTRAINT membership_plans_days_check CHECK (valid_days BETWEEN 1 AND 366),
        visit_limit integer,
        active boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT membership_plans_visits_check CHECK (
          (type = 'SINGLE' AND visit_limit = 1) OR (type <> 'SINGLE' AND visit_limit IS NULL)
        )
      )
    `);
    await queryRunner.query(
      'CREATE UNIQUE INDEX membership_plans_name_key ON membership_plans (lower(name))',
    );

    // A membership copies what the plan said at purchase time, so later plan edits do not change it.
    // The exclusion constraint allows one usable pass per user at a time: ACTIVE, with visits left.
    // An expired pass does not overlap a new one (the new one starts when it is bought).
    await queryRunner.query(`
      CREATE TABLE memberships (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL REFERENCES users (id),
        plan_id uuid NOT NULL REFERENCES membership_plans (id),
        type varchar(16) NOT NULL
          CONSTRAINT memberships_type_check CHECK (type IN ('SINGLE', 'MONTHLY', 'CORPORATE')),
        company_name varchar(100),
        starts_at timestamptz NOT NULL,
        expires_at timestamptz NOT NULL,
        remaining_visits integer CONSTRAINT memberships_visits_check CHECK (remaining_visits >= 0),
        status varchar(16) NOT NULL DEFAULT 'ACTIVE'
          CONSTRAINT memberships_status_check CHECK (status IN ('ACTIVE', 'CANCELLED')),
        price_paid_minor integer NOT NULL CONSTRAINT memberships_price_check CHECK (price_paid_minor > 0),
        created_at timestamptz NOT NULL DEFAULT now(),
        cancelled_at timestamptz,
        CONSTRAINT memberships_period_check CHECK (expires_at > starts_at),
        CONSTRAINT memberships_company_check CHECK ((type = 'CORPORATE') = (company_name IS NOT NULL)),
        CONSTRAINT memberships_single_check CHECK ((type = 'SINGLE') = (remaining_visits IS NOT NULL)),
        CONSTRAINT memberships_cancelled_check CHECK ((status = 'CANCELLED') = (cancelled_at IS NOT NULL)),
        CONSTRAINT memberships_one_usable_per_user EXCLUDE USING gist (
          user_id WITH =, tstzrange(starts_at, expires_at) WITH &&
        ) WHERE (status = 'ACTIVE' AND (remaining_visits IS NULL OR remaining_visits > 0))
      )
    `);
    await queryRunner.query(
      'CREATE INDEX memberships_user_created_idx ON memberships (user_id, created_at DESC, id)',
    );

    // The slot range is copied into the booking so the database can refuse two overlapping
    // CONFIRMED bookings of one user. The composite foreign key keeps the copy equal to the slot.
    await queryRunner.query(`
      ALTER TABLE bookings
        ADD COLUMN slot_starts_at timestamptz,
        ADD COLUMN slot_ends_at timestamptz,
        ADD COLUMN price_minor integer,
        ADD COLUMN funding varchar(8),
        ADD COLUMN membership_id uuid REFERENCES memberships (id),
        ADD COLUMN points_awarded integer
    `);
    await queryRunner.query(`
      UPDATE bookings b SET slot_starts_at = s.starts_at, slot_ends_at = s.ends_at
      FROM schedule_slots s WHERE s.id = b.slot_id
    `);
    await queryRunner.query(`
      ALTER TABLE bookings
        ALTER COLUMN slot_starts_at SET NOT NULL,
        ALTER COLUMN slot_ends_at SET NOT NULL
    `);
    await queryRunner.query(
      'ALTER TABLE schedule_slots ADD CONSTRAINT schedule_slots_id_time_key UNIQUE (id, starts_at, ends_at)',
    );
    await queryRunner.query(`
      ALTER TABLE bookings
        DROP CONSTRAINT bookings_slot_id_fkey,
        ADD CONSTRAINT bookings_slot_time_fkey FOREIGN KEY (slot_id, slot_starts_at, slot_ends_at)
          REFERENCES schedule_slots (id, starts_at, ends_at),
        ADD CONSTRAINT bookings_slot_range_check CHECK (slot_ends_at > slot_starts_at),
        ADD CONSTRAINT bookings_funding_check CHECK (funding IN ('FREE', 'PASS', 'PAYMENT')),
        ADD CONSTRAINT bookings_price_check CHECK (price_minor >= 0),
        ADD CONSTRAINT bookings_points_check CHECK (points_awarded >= 0),
        ADD CONSTRAINT bookings_terms_check CHECK (
          (status = 'CONFIRMED' AND price_minor IS NOT NULL AND funding IS NOT NULL AND points_awarded IS NOT NULL)
          OR (status <> 'CONFIRMED' AND price_minor IS NULL AND funding IS NULL
              AND points_awarded IS NULL AND membership_id IS NULL)
        ),
        ADD CONSTRAINT bookings_funding_terms_check CHECK (
          (funding = 'FREE') = (price_minor = 0) AND (funding = 'PASS') = (membership_id IS NOT NULL)
        ),
        ADD CONSTRAINT bookings_user_confirmed_no_overlap EXCLUDE USING gist (
          user_id WITH =, tstzrange(slot_starts_at, slot_ends_at) WITH &&
        ) WHERE (status = 'CONFIRMED')
    `);

    // One row per payment attempt. A declined attempt of a pass purchase has a plan but no
    // membership (none is created), so the target is a booking or a plan.
    await queryRunner.query(`
      CREATE TABLE payments (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL REFERENCES users (id),
        booking_id uuid REFERENCES bookings (id),
        plan_id uuid REFERENCES membership_plans (id),
        membership_id uuid REFERENCES memberships (id),
        amount_minor integer NOT NULL CONSTRAINT payments_amount_check CHECK (amount_minor > 0),
        currency char(3) NOT NULL DEFAULT 'UAH' CONSTRAINT payments_currency_check CHECK (currency = 'UAH'),
        status varchar(16) NOT NULL
          CONSTRAINT payments_status_check CHECK (status IN ('SUCCEEDED', 'DECLINED')),
        provider_ref varchar(64) NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT payments_target_check CHECK (num_nonnulls(booking_id, plan_id) = 1),
        CONSTRAINT payments_membership_check CHECK (
          membership_id IS NULL OR (plan_id IS NOT NULL AND status = 'SUCCEEDED')
        )
      )
    `);
    await queryRunner.query(
      'CREATE UNIQUE INDEX payments_provider_ref_key ON payments (provider_ref)',
    );
    // A booking or a membership is paid at most once.
    await queryRunner.query(
      `CREATE UNIQUE INDEX payments_booking_paid_key ON payments (booking_id) WHERE status = 'SUCCEEDED' AND booking_id IS NOT NULL`,
    );
    await queryRunner.query(
      'CREATE UNIQUE INDEX payments_membership_key ON payments (membership_id) WHERE membership_id IS NOT NULL',
    );
    await queryRunner.query(
      'CREATE INDEX payments_user_created_idx ON payments (user_id, created_at DESC, id)',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE payments');
    await queryRunner.query(`
      ALTER TABLE bookings
        DROP CONSTRAINT bookings_user_confirmed_no_overlap,
        DROP CONSTRAINT bookings_funding_terms_check,
        DROP CONSTRAINT bookings_terms_check,
        DROP CONSTRAINT bookings_points_check,
        DROP CONSTRAINT bookings_price_check,
        DROP CONSTRAINT bookings_funding_check,
        DROP CONSTRAINT bookings_slot_range_check,
        DROP CONSTRAINT bookings_slot_time_fkey,
        ADD CONSTRAINT bookings_slot_id_fkey FOREIGN KEY (slot_id) REFERENCES schedule_slots (id),
        DROP COLUMN points_awarded,
        DROP COLUMN membership_id,
        DROP COLUMN funding,
        DROP COLUMN price_minor,
        DROP COLUMN slot_ends_at,
        DROP COLUMN slot_starts_at
    `);
    await queryRunner.query(
      'ALTER TABLE schedule_slots DROP CONSTRAINT schedule_slots_id_time_key',
    );
    await queryRunner.query('DROP TABLE memberships');
    await queryRunner.query('DROP TABLE membership_plans');
  }
}
