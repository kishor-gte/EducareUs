-- Incremental CMS Module Migration (non-destructive)
DO $$ BEGIN
  CREATE TYPE "CmsPageCategory" AS ENUM (
    'TERMS_AND_CONDITIONS',
    'PRIVACY_POLICY',
    'CONTACT_US',
    'REFUND_CANCELLATION_POLICY',
    'ABOUT_US'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "CmsRevisionAction" AS ENUM (
    'CREATED',
    'DRAFT_SAVED',
    'PUBLISHED',
    'UNPUBLISHED',
    'DELETED',
    'RESTORED'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "CmsEnquiryStatus" AS ENUM (
    'NEW',
    'IN_PROGRESS',
    'RESOLVED'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "cms_pages" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "category" "CmsPageCategory" NOT NULL,
  "slug" VARCHAR(128) NOT NULL,
  "has_draft" BOOLEAN NOT NULL DEFAULT false,
  "draft_title" VARCHAR(256),
  "draft_heading" VARCHAR(256),
  "draft_content_html" TEXT,
  "draft_structured_data" JSONB,
  "draft_effective_date" DATE,
  "draft_seo_title" VARCHAR(256),
  "draft_seo_description" VARCHAR(512),
  "is_published" BOOLEAN NOT NULL DEFAULT false,
  "published_version" INTEGER NOT NULL DEFAULT 0,
  "published_title" VARCHAR(256),
  "published_heading" VARCHAR(256),
  "published_content_html" TEXT,
  "published_structured_data" JSONB,
  "published_effective_date" DATE,
  "published_seo_title" VARCHAR(256),
  "published_seo_description" VARCHAR(512),
  "published_at" TIMESTAMPTZ(6),
  "published_by_id" UUID,
  "last_modified_by_id" UUID,
  "last_modified_by_name" VARCHAR(160),
  "deleted_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "cms_pages_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "cms_pages_category_key" ON "cms_pages"("category");
CREATE UNIQUE INDEX IF NOT EXISTS "cms_pages_slug_key" ON "cms_pages"("slug");
CREATE INDEX IF NOT EXISTS "cms_pages_is_published_deleted_at_idx" ON "cms_pages"("is_published", "deleted_at");

CREATE TABLE IF NOT EXISTS "cms_blog_categories" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "name" VARCHAR(128) NOT NULL,
  "slug" VARCHAR(128) NOT NULL,
  "description" VARCHAR(512),
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "cms_blog_categories_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "cms_blog_categories_slug_key" ON "cms_blog_categories"("slug");
CREATE INDEX IF NOT EXISTS "cms_blog_categories_is_active_idx" ON "cms_blog_categories"("is_active");

CREATE TABLE IF NOT EXISTS "cms_blog_posts" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "slug" VARCHAR(200) NOT NULL,
  "has_draft" BOOLEAN NOT NULL DEFAULT true,
  "draft_title" VARCHAR(256),
  "draft_short_description" VARCHAR(512),
  "draft_content_html" TEXT,
  "draft_featured_image_url" VARCHAR(512),
  "draft_author_name" VARCHAR(160),
  "draft_category_id" UUID,
  "draft_tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "draft_seo_title" VARCHAR(256),
  "draft_seo_description" VARCHAR(512),
  "is_published" BOOLEAN NOT NULL DEFAULT false,
  "published_version" INTEGER NOT NULL DEFAULT 0,
  "published_title" VARCHAR(256),
  "published_short_description" VARCHAR(512),
  "published_content_html" TEXT,
  "published_featured_image_url" VARCHAR(512),
  "published_author_name" VARCHAR(160),
  "published_category_id" UUID,
  "published_tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "published_seo_title" VARCHAR(256),
  "published_seo_description" VARCHAR(512),
  "published_at" TIMESTAMPTZ(6),
  "published_by_id" UUID,
  "last_modified_by_id" UUID,
  "last_modified_by_name" VARCHAR(160),
  "deleted_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "cms_blog_posts_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "cms_blog_posts_draft_category_id_fkey" FOREIGN KEY ("draft_category_id") REFERENCES "cms_blog_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "cms_blog_posts_published_category_id_fkey" FOREIGN KEY ("published_category_id") REFERENCES "cms_blog_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "cms_blog_posts_slug_key" ON "cms_blog_posts"("slug");
CREATE INDEX IF NOT EXISTS "cms_blog_posts_is_published_deleted_at_published_at_idx" ON "cms_blog_posts"("is_published", "deleted_at", "published_at");
CREATE INDEX IF NOT EXISTS "cms_blog_posts_draft_category_id_idx" ON "cms_blog_posts"("draft_category_id");
CREATE INDEX IF NOT EXISTS "cms_blog_posts_published_category_id_idx" ON "cms_blog_posts"("published_category_id");

CREATE TABLE IF NOT EXISTS "cms_faqs" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "has_draft" BOOLEAN NOT NULL DEFAULT true,
  "draft_question" VARCHAR(512),
  "draft_answer_html" TEXT,
  "draft_category" VARCHAR(128),
  "draft_display_order" INTEGER NOT NULL DEFAULT 0,
  "is_published" BOOLEAN NOT NULL DEFAULT false,
  "published_version" INTEGER NOT NULL DEFAULT 0,
  "published_question" VARCHAR(512),
  "published_answer_html" TEXT,
  "published_category" VARCHAR(128),
  "published_display_order" INTEGER NOT NULL DEFAULT 0,
  "published_at" TIMESTAMPTZ(6),
  "published_by_id" UUID,
  "last_modified_by_id" UUID,
  "last_modified_by_name" VARCHAR(160),
  "deleted_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "cms_faqs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "cms_faqs_is_published_deleted_at_published_display_order_idx" ON "cms_faqs"("is_published", "deleted_at", "published_display_order");

CREATE TABLE IF NOT EXISTS "cms_revisions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "entity_type" VARCHAR(32) NOT NULL,
  "entity_id" UUID NOT NULL,
  "page_id" UUID,
  "blog_post_id" UUID,
  "action" "CmsRevisionAction" NOT NULL,
  "version_number" INTEGER NOT NULL DEFAULT 1,
  "title" VARCHAR(256),
  "snapshot" JSONB NOT NULL,
  "actor_id" UUID NOT NULL,
  "actor_name" VARCHAR(160),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "cms_revisions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "cms_revisions_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "cms_pages"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "cms_revisions_blog_post_id_fkey" FOREIGN KEY ("blog_post_id") REFERENCES "cms_blog_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "cms_revisions_entity_type_entity_id_created_at_idx" ON "cms_revisions"("entity_type", "entity_id", "created_at");
CREATE INDEX IF NOT EXISTS "cms_revisions_page_id_idx" ON "cms_revisions"("page_id");
CREATE INDEX IF NOT EXISTS "cms_revisions_blog_post_id_idx" ON "cms_revisions"("blog_post_id");

CREATE TABLE IF NOT EXISTS "cms_contact_enquiries" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "full_name" VARCHAR(160) NOT NULL,
  "email" VARCHAR(255) NOT NULL,
  "mobile_number" VARCHAR(24) NOT NULL,
  "subject" VARCHAR(256) NOT NULL,
  "message" TEXT NOT NULL,
  "status" "CmsEnquiryStatus" NOT NULL DEFAULT 'NEW',
  "admin_notes" TEXT,
  "ip_address" VARCHAR(64),
  "user_agent" VARCHAR(512),
  "resolved_at" TIMESTAMPTZ(6),
  "resolved_by_id" UUID,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "cms_contact_enquiries_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "cms_contact_enquiries_status_created_at_idx" ON "cms_contact_enquiries"("status", "created_at");
CREATE INDEX IF NOT EXISTS "cms_contact_enquiries_email_idx" ON "cms_contact_enquiries"("email");

CREATE TABLE IF NOT EXISTS "cms_media_assets" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "file_name" VARCHAR(255) NOT NULL,
  "mime_type" VARCHAR(96) NOT NULL,
  "size_bytes" INTEGER NOT NULL,
  "storage_path" VARCHAR(512) NOT NULL,
  "public_url" VARCHAR(512) NOT NULL,
  "uploaded_by_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "cms_media_assets_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "cms_media_assets_uploaded_by_id_created_at_idx" ON "cms_media_assets"("uploaded_by_id", "created_at");
