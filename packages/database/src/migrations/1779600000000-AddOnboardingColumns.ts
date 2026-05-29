import { MigrationInterface, QueryRunner } from "typeorm";

export class AddOnboardingColumns1779600000000 implements MigrationInterface {
    name = 'AddOnboardingColumns1779600000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user" ADD "onboarding_completed" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "user" ADD "first_login_at" TIMESTAMP WITH TIME ZONE DEFAULT null`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "first_login_at"`);
        await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "onboarding_completed"`);
    }
}
