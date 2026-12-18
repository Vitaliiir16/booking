import type { MigrationInterface, QueryRunner } from 'typeorm';

// Needed later for exclusion constraints that forbid overlapping schedule slots.
export class EnableBtreeGist1797681600000 implements MigrationInterface {
  name = 'EnableBtreeGist1797681600000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS btree_gist');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP EXTENSION IF EXISTS btree_gist');
  }
}
