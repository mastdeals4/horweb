-- =============================================================
-- House of Remedies by HEER — Supabase Migration Scripts
-- Run these in your Supabase SQL editor:
--   Dashboard → SQL Editor → New query → paste → Run
-- Project: gtyxjbpbsvzdqfiamnvh
-- =============================================================

-- 1. SETTINGS TABLE
-- Stores global website configuration (e.g. shopping_mode toggle)
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Insert default shopping_mode = 'off'
INSERT INTO settings (key, value)
VALUES ('shopping_mode', 'off')
ON CONFLICT (key) DO NOTHING;

-- RLS: Anyone can read settings; only service_role can write
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "settings_public_read" ON settings;
CREATE POLICY "settings_public_read"
  ON settings FOR SELECT
  TO public
  USING (true);


-- 2. INQUIRY LEADS TABLE
-- Stores leads submitted from the website's inquiry forms
CREATE TABLE IF NOT EXISTS inquiry_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  product_name TEXT,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'closed')),
  source TEXT NOT NULL DEFAULT 'web',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS: Anyone (including anon) can insert; service_role can read all
ALTER TABLE inquiry_leads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "inquiry_leads_anon_insert" ON inquiry_leads;
CREATE POLICY "inquiry_leads_anon_insert"
  ON inquiry_leads FOR INSERT
  TO public
  WITH CHECK (true);

DROP POLICY IF EXISTS "inquiry_leads_service_read" ON inquiry_leads;
CREATE POLICY "inquiry_leads_service_read"
  ON inquiry_leads FOR SELECT
  TO service_role
  USING (true);

DROP POLICY IF EXISTS "inquiry_leads_own_read" ON inquiry_leads;
CREATE POLICY "inquiry_leads_own_read"
  ON inquiry_leads FOR SELECT
  TO authenticated
  USING (email = (auth.jwt() ->> 'email'));


-- 3. PRODUCT WEB META TABLE
-- Website-specific product content (slugs, Vastu info, taglines)
-- without cluttering the ERP products table
CREATE TABLE IF NOT EXISTS product_web_meta (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  tagline TEXT,
  vastu_direction TEXT[] DEFAULT '{}',
  vastu_benefit TEXT[] DEFAULT '{}',
  placement_note TEXT,
  where_to_use TEXT,
  expected_results TEXT,
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for fast slug and product_id lookups
CREATE INDEX IF NOT EXISTS product_web_meta_slug_idx ON product_web_meta(slug);
CREATE INDEX IF NOT EXISTS product_web_meta_product_id_idx ON product_web_meta(product_id);

-- RLS: Anyone can read published meta; service_role has full access
ALTER TABLE product_web_meta ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "product_web_meta_public_read" ON product_web_meta;
CREATE POLICY "product_web_meta_public_read"
  ON product_web_meta FOR SELECT
  TO public
  USING (is_published = true);

DROP POLICY IF EXISTS "product_web_meta_service_all" ON product_web_meta;
CREATE POLICY "product_web_meta_service_all"
  ON product_web_meta FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);


-- =============================================================
-- DONE. After running these migrations:
-- 1. The website reads shopping_mode from the settings table
-- 2. Inquiry leads from the website will be stored
-- 3. You can add web content per product in the ERP (slugs, taglines, Vastu info)
-- =============================================================
