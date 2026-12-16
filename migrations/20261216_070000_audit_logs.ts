import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "enum_audit_logs_action" AS ENUM ('create', 'update', 'delete');
    CREATE TABLE "audit_logs" (
      "id" serial PRIMARY KEY NOT NULL,
      "actor_email" varchar NOT NULL,
      "actor_role" varchar NOT NULL,
      "action" "enum_audit_logs_action" NOT NULL,
      "entity" varchar NOT NULL,
      "document_id" varchar NOT NULL,
      "document_label" varchar NOT NULL,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    CREATE TABLE "audit_logs_changes" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL,
      "id" varchar PRIMARY KEY NOT NULL,
      "field" varchar NOT NULL,
      "before" varchar,
      "after" varchar
    );
    CREATE INDEX "audit_logs_updated_at_idx" ON "audit_logs" USING btree ("updated_at");
    CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs" USING btree ("created_at");
    CREATE INDEX "audit_logs_changes_order_idx" ON "audit_logs_changes" USING btree ("_order");
    CREATE INDEX "audit_logs_changes_parent_id_idx" ON "audit_logs_changes" USING btree ("_parent_id");
    ALTER TABLE "audit_logs_changes" ADD CONSTRAINT "audit_logs_changes_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."audit_logs"("id") ON DELETE cascade ON UPDATE no action;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE "audit_logs_changes";
    DROP TABLE "audit_logs";
    DROP TYPE "enum_audit_logs_action";
  `)
}
