import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "media" ADD COLUMN "image_title" varchar;
  ALTER TABLE "media" ADD COLUMN "caption" varchar;
  ALTER TABLE "page_seo" ADD COLUMN "h1_override" varchar;
  ALTER TABLE "page_seo" ADD COLUMN "focus_keyword" varchar;
  ALTER TABLE "page_seo" ADD COLUMN "secondary_keywords" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "media" DROP COLUMN "image_title";
  ALTER TABLE "media" DROP COLUMN "caption";
  ALTER TABLE "page_seo" DROP COLUMN "h1_override";
  ALTER TABLE "page_seo" DROP COLUMN "focus_keyword";
  ALTER TABLE "page_seo" DROP COLUMN "secondary_keywords";`)
}
