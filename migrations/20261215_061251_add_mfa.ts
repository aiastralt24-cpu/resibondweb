import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "mfa_credentials" (
    "id" serial PRIMARY KEY NOT NULL,
    "identity" varchar NOT NULL,
    "generation" varchar NOT NULL,
    "encrypted_secret" varchar NOT NULL,
    "active" boolean DEFAULT false NOT NULL,
    "recovery_hashes" jsonb,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "mfa_events" (
    "id" serial PRIMARY KEY NOT NULL,
    "key" varchar NOT NULL,
    "kind" varchar NOT NULL,
    "expires_at" timestamp(3) with time zone NOT NULL,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "mfa_credentials_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "mfa_events_id" integer;
  CREATE UNIQUE INDEX "mfa_credentials_identity_idx" ON "mfa_credentials" USING btree ("identity");
  CREATE UNIQUE INDEX "mfa_credentials_generation_idx" ON "mfa_credentials" USING btree ("generation");
  CREATE INDEX "mfa_credentials_updated_at_idx" ON "mfa_credentials" USING btree ("updated_at");
  CREATE INDEX "mfa_credentials_created_at_idx" ON "mfa_credentials" USING btree ("created_at");
  CREATE UNIQUE INDEX "mfa_events_key_idx" ON "mfa_events" USING btree ("key");
  CREATE INDEX "mfa_events_expires_at_idx" ON "mfa_events" USING btree ("expires_at");
  CREATE INDEX "mfa_events_updated_at_idx" ON "mfa_events" USING btree ("updated_at");
  CREATE INDEX "mfa_events_created_at_idx" ON "mfa_events" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_mfa_credentials_fk" FOREIGN KEY ("mfa_credentials_id") REFERENCES "public"."mfa_credentials"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_mfa_events_fk" FOREIGN KEY ("mfa_events_id") REFERENCES "public"."mfa_events"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_mfa_credentials_id_idx" ON "payload_locked_documents_rels" USING btree ("mfa_credentials_id");
  CREATE INDEX "payload_locked_documents_rels_mfa_events_id_idx" ON "payload_locked_documents_rels" USING btree ("mfa_events_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_mfa_credentials_fk";
    ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_mfa_events_fk";
    DROP INDEX "payload_locked_documents_rels_mfa_credentials_id_idx";
    DROP INDEX "payload_locked_documents_rels_mfa_events_id_idx";
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "mfa_credentials_id";
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "mfa_events_id";
    DROP TABLE "mfa_credentials";
    DROP TABLE "mfa_events";`)
}
