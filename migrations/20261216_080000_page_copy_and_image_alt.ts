import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "page_seo" ADD COLUMN "intro_override" varchar;
    CREATE TABLE "page_seo_content_sections" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL,
      "id" varchar PRIMARY KEY NOT NULL,
      "heading" varchar NOT NULL,
      "body" varchar NOT NULL
    );
    CREATE TABLE "site_image_alts" (
      "id" serial PRIMARY KEY NOT NULL,
      "image_path" varchar NOT NULL,
      "alt_text" varchar,
      "decorative" boolean DEFAULT false NOT NULL,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    CREATE INDEX "page_seo_content_sections_order_idx" ON "page_seo_content_sections" USING btree ("_order");
    CREATE INDEX "page_seo_content_sections_parent_id_idx" ON "page_seo_content_sections" USING btree ("_parent_id");
    CREATE INDEX "site_image_alts_updated_at_idx" ON "site_image_alts" USING btree ("updated_at");
    CREATE INDEX "site_image_alts_created_at_idx" ON "site_image_alts" USING btree ("created_at");
    CREATE UNIQUE INDEX "site_image_alts_image_path_idx" ON "site_image_alts" USING btree ("image_path");
    ALTER TABLE "page_seo_content_sections" ADD CONSTRAINT "page_seo_content_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."page_seo"("id") ON DELETE cascade ON UPDATE no action;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE "page_seo_content_sections";
    DROP TABLE "site_image_alts";
    ALTER TABLE "page_seo" DROP COLUMN "intro_override";
  `)
}
