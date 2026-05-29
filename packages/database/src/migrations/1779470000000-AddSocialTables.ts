import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSocialTables1779470000000 implements MigrationInterface {
    name = 'AddSocialTables1779470000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Event subscriptions (many-to-many user-program)
        await queryRunner.query(`CREATE TABLE "event_subscription" ("id_subscription" SERIAL NOT NULL, "id_user" integer NOT NULL, "id_program" integer NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_event_subscription" PRIMARY KEY ("id_subscription"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_event_subscription_user_program" ON "event_subscription" ("id_user", "id_program") `);
        await queryRunner.query(`ALTER TABLE "event_subscription" ADD CONSTRAINT "FK_event_sub_user" FOREIGN KEY ("id_user") REFERENCES "user"("id_user") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "event_subscription" ADD CONSTRAINT "FK_event_sub_program" FOREIGN KEY ("id_program") REFERENCES "program"("id_program") ON DELETE CASCADE ON UPDATE NO ACTION`);

        // Study sessions
        await queryRunner.query(`CREATE TABLE "study_session" ("id_session" SERIAL NOT NULL, "id_group" integer NOT NULL, "title" character varying NOT NULL, "description" text, "date" character varying NOT NULL, "time" character varying NOT NULL, "duration" integer NOT NULL, "location" character varying NOT NULL, "creator_id" integer NOT NULL, "series_id" character varying, "recurrence_rule" text, "status" character varying NOT NULL DEFAULT 'scheduled', "reminder_minutes_before" integer NOT NULL DEFAULT 30, "attendees" text, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_study_session" PRIMARY KEY ("id_session"))`);
        await queryRunner.query(`CREATE INDEX "IDX_study_session_group" ON "study_session" ("id_group") `);
        await queryRunner.query(`CREATE INDEX "IDX_study_session_date" ON "study_session" ("date") `);
        await queryRunner.query(`ALTER TABLE "study_session" ADD CONSTRAINT "FK_study_session_group" FOREIGN KEY ("id_group") REFERENCES "group"("id_group") ON DELETE CASCADE ON UPDATE NO ACTION`);

        // Resources (files/links shared in groups)
        await queryRunner.query(`CREATE TABLE "resource" ("id_resource" SERIAL NOT NULL, "id_group" integer NOT NULL, "type" character varying NOT NULL DEFAULT 'file', "title" character varying, "url" character varying, "description" text, "uploaded_by" integer, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_resource" PRIMARY KEY ("id_resource"))`);
        await queryRunner.query(`CREATE INDEX "IDX_resource_group" ON "resource" ("id_group") `);
        await queryRunner.query(`ALTER TABLE "resource" ADD CONSTRAINT "FK_resource_group" FOREIGN KEY ("id_group") REFERENCES "group"("id_group") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "resource" ADD CONSTRAINT "FK_resource_user" FOREIGN KEY ("uploaded_by") REFERENCES "user"("id_user") ON DELETE SET NULL ON UPDATE NO ACTION`);

        // Forum questions
        await queryRunner.query(`CREATE TABLE "forum_question" ("id_question" SERIAL NOT NULL, "id_subject" integer NOT NULL, "title" character varying NOT NULL, "body" text NOT NULL, "author_id" integer NOT NULL, "author_name" character varying NOT NULL, "status" character varying NOT NULL DEFAULT 'open', "accepted_answer_id" integer, "vote_count" integer NOT NULL DEFAULT 0, "votes" text, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_forum_question" PRIMARY KEY ("id_question"))`);
        await queryRunner.query(`CREATE INDEX "IDX_forum_question_subject" ON "forum_question" ("id_subject") `);
        await queryRunner.query(`ALTER TABLE "forum_question" ADD CONSTRAINT "FK_forum_question_subject" FOREIGN KEY ("id_subject") REFERENCES "course"("id_course") ON DELETE CASCADE ON UPDATE NO ACTION`);

        // Forum answers
        await queryRunner.query(`CREATE TABLE "forum_answer" ("id_answer" SERIAL NOT NULL, "id_subject" integer NOT NULL, "id_question" integer NOT NULL, "body" text NOT NULL, "author_id" integer NOT NULL, "author_name" character varying NOT NULL, "is_accepted" boolean NOT NULL DEFAULT false, "vote_count" integer NOT NULL DEFAULT 0, "votes" text, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_forum_answer" PRIMARY KEY ("id_answer"))`);
        await queryRunner.query(`CREATE INDEX "IDX_forum_answer_question" ON "forum_answer" ("id_question") `);
        await queryRunner.query(`CREATE INDEX "IDX_forum_answer_subject" ON "forum_answer" ("id_subject") `);
        await queryRunner.query(`ALTER TABLE "forum_answer" ADD CONSTRAINT "FK_forum_answer_question" FOREIGN KEY ("id_question") REFERENCES "forum_question"("id_question") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "forum_answer" ADD CONSTRAINT "FK_forum_answer_subject" FOREIGN KEY ("id_subject") REFERENCES "course"("id_course") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "forum_answer" DROP CONSTRAINT "FK_forum_answer_subject"`);
        await queryRunner.query(`ALTER TABLE "forum_answer" DROP CONSTRAINT "FK_forum_answer_question"`);
        await queryRunner.query(`DROP TABLE "forum_answer"`);
        await queryRunner.query(`ALTER TABLE "forum_question" DROP CONSTRAINT "FK_forum_question_subject"`);
        await queryRunner.query(`DROP TABLE "forum_question"`);
        await queryRunner.query(`ALTER TABLE "resource" DROP CONSTRAINT "FK_resource_user"`);
        await queryRunner.query(`ALTER TABLE "resource" DROP CONSTRAINT "FK_resource_group"`);
        await queryRunner.query(`DROP TABLE "resource"`);
        await queryRunner.query(`ALTER TABLE "study_session" DROP CONSTRAINT "FK_study_session_group"`);
        await queryRunner.query(`DROP TABLE "study_session"`);
        await queryRunner.query(`ALTER TABLE "event_subscription" DROP CONSTRAINT "FK_event_sub_program"`);
        await queryRunner.query(`ALTER TABLE "event_subscription" DROP CONSTRAINT "FK_event_sub_user"`);
        await queryRunner.query(`DROP TABLE "event_subscription"`);
    }
}
