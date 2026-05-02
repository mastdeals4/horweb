# House of Remedies — Backend Requirements

This document lists everything the **ERP / backend team** needs to wire up for the customer-facing website (`heer-website`) to work end-to-end. The website already exists and uses your Supabase project (`gtyxjbpbsvzdqfiamnvh`) directly.

Each section is written so you can copy the SQL straight into the Supabase SQL editor, or hand the prompt to a backend developer / AI assistant.

---

## Phase 1 — Customer profile fields  (CRITICAL — blocks the dashboard)

The website's "My Account" page needs to show and edit name, phone, city, customer type, GST number etc. Today the `user_profiles` table only has `id, email, role, created_at, updated_at`.

### What to add

```sql
ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS name          text,
  ADD COLUMN IF NOT EXISTS phone         text,
  ADD COLUMN IF NOT EXISTS city          text,
  ADD COLUMN IF NOT EXISTS customer_type text CHECK (customer_type IN ('B2C','B2B')) DEFAULT 'B2C',
  ADD COLUMN IF NOT EXISTS pending_b2b   boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS gst_number    text;

-- Allow each user to read & update their own profile row
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users read own profile" ON public.user_profiles;
CREATE POLICY "users read own profile"
  ON public.user_profiles FOR SELECT
  USING (auth.email() = email);

DROP POLICY IF EXISTS "users update own profile" ON public.user_profiles;
CREATE POLICY "users update own profile"
  ON public.user_profiles FOR UPDATE
  USING (auth.email() = email)
  WITH CHECK (auth.email() = email);
```

> The website only allows editing `name, phone, city, gst_number`. The `customer_type` and `pending_b2b` flags must stay admin-only (do **not** include them in the UPDATE policy if you want to lock them down further).

### Linking auth users to customers

Sales orders, invoices and delivery challans are linked to `customers.id`, not `user_profiles.id`. For the dashboard to show a customer's orders we look up `customers.email = auth user's email`.

Please make sure that **whenever you create a customer record in the ERP, the `customers.email` matches the email the user signs in with** on the website. If you'd prefer a hard FK, add:

```sql
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS auth_user_id uuid REFERENCES auth.users(id);
```

…and tell us — we'll switch the website to use `auth_user_id` instead of email matching.

---

## Phase 2 — Product enhancements  (Multiple images, specs, web visibility toggle)

Today `products` has a single `image_url`. We need richer product pages like a normal e-commerce site.

### What to add

```sql
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS short_description text,
  ADD COLUMN IF NOT EXISTS images            text[],     -- array of public image URLs
  ADD COLUMN IF NOT EXISTS specs             jsonb,      -- e.g. {"material":"Brass","weight":"250g","dimensions":"4x4x6 in"}
  ADD COLUMN IF NOT EXISTS tags              text[],
  ADD COLUMN IF NOT EXISTS show_on_website   boolean DEFAULT false;
```

**`show_on_website` is the per-product visibility toggle the team asked for.** The website only lists products where `show_on_website = true AND is_active = true`. (Tell us when this column exists — we'll flip the queries over.)

### Optional: dedicated images table (recommended for ordering)

If you'd rather manage images as their own rows (with sort order, alt text, primary flag) instead of a `text[]`, add this:

```sql
CREATE TABLE IF NOT EXISTS public.product_images (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id  uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  url         text NOT NULL,
  alt_text    text,
  sort_order  int  NOT NULL DEFAULT 0,
  is_primary  boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS product_images_product_id_idx
  ON public.product_images(product_id);

ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public read product images" ON public.product_images;
CREATE POLICY "public read product images"
  ON public.product_images FOR SELECT
  USING (true);
```

### ERP UI — admin checklist

In the ERP product editor please add fields for:

1. **Show on Website** — checkbox bound to `products.show_on_website`.
2. **Short description** — single-line subtitle shown below the product name on the website.
3. **Images** — multi-image uploader (Supabase Storage). Save the first image to `image_url` for backwards compat and the full ordered list to `images[]` (or rows in `product_images`).
4. **Specs** — key/value editor saving to `specs` jsonb. The website will render these as a "Specifications" table.
5. **Tags** — comma-separated input bound to `tags`.

---

## Phase 3 — Web meta (Vastu fields & SEO slug)

The `product_web_meta` table is already created. The ERP admin should be able to edit one row per product:

| Column | UI |
|---|---|
| `slug` | URL slug, auto-suggest from product name |
| `tagline` | Short tagline above description |
| `vastu_direction` | Multi-select: North, South, East, West, North-East, North-West, South-East, South-West |
| `vastu_benefit` | Multi-select tag input (e.g. "Wealth", "Peace", "Health", "Career") |
| `placement_note` | Where to place it in the home |
| `where_to_use` | Free text |
| `expected_results` | Free text |
| `is_published` | Boolean — only published rows are queried by the website |

These fields drive the filters on the Products page and the "Vastu directions" section on the homepage.

---

## Phase 4 — Shopping mode toggle  (Already wired — admin UI needed)

The website reads `settings.shopping_mode` and switches behaviour:

- `off` → "Inquiry only" mode. No prices, no cart. CTA is "Send Inquiry" + WhatsApp.
- `on`  → Full e-commerce. Prices visible, "Add to Cart" buttons, checkout enabled.

The row is already there. We just need an admin-side toggle in the ERP:

```sql
-- Flip on:
UPDATE public.settings SET value = 'on'  WHERE key = 'shopping_mode';
-- Flip off:
UPDATE public.settings SET value = 'off' WHERE key = 'shopping_mode';
```

Please also make sure the `settings` table has a `service_role`-or-admin update policy so only authorised users can flip it.

---

## Phase 5 — B2B pricing RPC

The website calls `supabase.rpc("get_b2b_rate", { p_product_id, p_user_id })` for B2B users. If it's not present yet, please add:

```sql
CREATE OR REPLACE FUNCTION public.get_b2b_rate(
  p_product_id uuid,
  p_user_id    uuid     -- this is user_profiles.id
) RETURNS numeric
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_email text;
  v_customer_id uuid;
  v_rate numeric;
BEGIN
  SELECT email INTO v_email FROM public.user_profiles WHERE id = p_user_id;
  SELECT id    INTO v_customer_id FROM public.customers WHERE email = v_email;

  IF v_customer_id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT rate INTO v_rate
  FROM public.customer_rate_cards
  WHERE customer_id = v_customer_id AND product_id = p_product_id
  LIMIT 1;

  RETURN v_rate;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_b2b_rate(uuid, uuid) TO anon, authenticated;
```

---

## Phase 6 — Checkout (when shopping mode goes live)

When you turn shopping mode on we'll need:

1. **Razorpay credentials** — set as Supabase secrets:
   - `RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET`
2. **Edge function** `create-razorpay-order` — creates a Razorpay order server-side and returns the order_id to the website. We can write this for you.
3. **Webhook endpoint** — verifies payment success and calls your existing `create_sales_order` RPC.
4. The existing RPCs `create_sales_order`, `create_delivery_challan`, `create_invoice` should accept being called from the website (verify their RLS / role grants).

Tell us when Razorpay is provisioned and we'll wire the checkout flow.

---

## Phase 7 — Inquiry & lead capture  (Already live)

The website writes inquiries to `public.inquiry_leads`. ERP admin should:

- See a "Leads" inbox sorted by `status` (`new` → `contacted` → `closed`).
- Be able to update `status` and add internal notes.
- Optionally convert a lead → customer + sales_order.

---

## Quick "is everything ready?" checklist

Please tick these off in the ERP / Supabase project:

- [ ] `user_profiles` has `name, phone, city, customer_type, pending_b2b, gst_number` columns
- [ ] `user_profiles` RLS allows the signed-in user to SELECT and UPDATE their own row
- [ ] `customers.email` matches the website signup email for every B2B / repeat customer
- [ ] `products.show_on_website` column exists and is set to `true` for the items you want listed
- [ ] `products.images` (or `product_images` table) is populated for at least the launch SKUs
- [ ] `products.specs` is filled for the launch SKUs
- [ ] `products.short_description` is filled
- [ ] `product_web_meta` rows exist with `is_published = true` for every launch SKU
- [ ] `settings.shopping_mode` is set to the desired initial value (`off` for launch, `on` later)
- [ ] `get_b2b_rate(uuid, uuid)` RPC exists and returns rates
- [ ] `customer_rate_cards` populated for B2B customers
- [ ] (When shopping mode goes on) Razorpay keys saved as Supabase secrets

When each phase is done, tell us and we'll switch the website queries over.
