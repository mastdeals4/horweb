# House of Remedies — Website ↔ ERP Backend Requirements

This document is the handoff between the customer-facing website (this repo) and the existing Supabase ERP project (`gtyxjbpbsvzdqfiamnvh`). It tells the ERP backend team **exactly what the website needs from the database** so the site can light up end-to-end.

> **All findings below were verified against the live database on 2026-05-02 via the Supabase REST API using the service-role key.** Row counts, columns, and sample data are real, not assumed.

> **Important: this website does NOT collect or display GST anywhere.** The `customers.gstin` column already exists in the DB and is used by ERP invoicing — we just don't surface it on the website.

---

## 1. The big picture (read this first)

The website does **not** create its own customer/profile table. It uses what's already in the ERP:

| Concern | Source of truth | Linked by |
|---|---|---|
| Auth (email + password) | `auth.users` (Supabase Auth) | — |
| Customer profile (name, phone, address, B2B/B2C) | `public.customers` (27 cols, **6 rows** today) | `customers.email == auth.users.email` (case-insensitive) |
| Catalog | `public.products` (90 active rows) + `product_web_meta` (**only 1 published**) + `product_variants` (11) | — |
| B2B per-customer pricing | `public.customer_rate_cards` (1 row today, **with effective_from / effective_to**) | `(customer_id, product_id)` |
| Orders shown in My Account | `public.sales_orders` (14 rows) | `customer_id` |
| Invoices shown in My Account | `public.invoices` (8 rows) | `customer_id` |
| Deliveries shown in My Account | `public.delivery_challans` (11 rows) | `customer_id` |
| Inquiry leads | `public.inquiry_leads` (empty) | `email` |
| Shopping mode toggle | `public.settings` row `key='shopping_mode'`, `value='on'` ✅ | — |

**`public.user_profiles` is for ERP staff/admin only** (3 rows: 1 admin + staff). It only has 7 columns (`id, email, username, display_name, role, created_at, updated_at`) — it does not have `customer_type`, `pending_b2b`, `phone`, `city`, `gst_number` etc. The website intentionally does **not** read or write it.

---

## 2. What is already correct in the database — no action needed ✅

These were verified live on 2026-05-02 and the website is coded against them:

- ✅ `customers` has every field the website needs: `id, name, email, phone, alt_phone, address, address2, city, state, pincode, gstin, category, tags, notes, is_active, opening_balance, balance, total_revenue, project_status, conversion_stage, project_value, customer_score, created_at, updated_at` (27 columns total)
- ✅ `customers.category` is the B2B/B2C flag — values in live data: `"B2C"` and `"B2B"`. The website treats `category === "B2B"` as B2B.
- ✅ `customer_rate_cards` exists with `id, customer_id, product_id, rate, effective_from, effective_to, is_active, notes, created_at, updated_at` (10 columns). The website respects `effective_from`/`effective_to` (skips expired/future rates).
- ✅ `sales_orders` (32 cols), `invoices` (40 cols), `delivery_challans` (30 cols) all link to `customers` via `customer_id` and have an `is_b2b` flag.
- ✅ `settings` row `key='shopping_mode'` is currently `'on'`.
- ✅ `inquiry_leads` table exists with the columns the inquiry form posts (`name, phone, email, product_id, product_name, message, status, source`).
- ✅ One **B2B test scenario is already seeded** — see Section 7.

---

## 3. What needs ERP team action — Phase 1 (must-have, blocking)

### 3.1 Customer email data quality (HIGH PRIORITY)

**Live finding:** 5 of 6 customers have `email = ''` (empty string) instead of NULL. Only the test customer has a real email.

| Customer name | Email | Category |
|---|---|---|
| B2B Test Customer | `b2btest@heer.test` | B2C ⚠️ should be B2B |
| amruta bhandari | `''` | B2C |
| Saaksshi Divyesh Gala | `''` | B2B |
| aryan patil | `''` | B2B |
| SAMIKSHA RAKA | `''` | B2C |
| Kunal | `''` | B2B |

**Why this matters:** The website matches a signed-in user to their customer row by email. A customer with an empty email cannot log in to the website and see their own orders/invoices/B2B prices.

**Action:**
1. In the ERP, start collecting email for every customer going forward.
2. Backfill emails for existing customers where you have one. Empty-string `email` should be set to `NULL` (cleaner than `''`):
   ```sql
   UPDATE public.customers SET email = NULL WHERE trim(email) = '';
   ```
3. Add a unique partial index so the same email can't end up on two customer rows:
   ```sql
   CREATE UNIQUE INDEX IF NOT EXISTS customers_email_unique_idx
     ON public.customers (lower(email))
     WHERE email IS NOT NULL;
   ```

### 3.2 RLS policies — let signed-in customers read their own data

Right now, anonymous and authenticated users probably can't read their own customer row, orders, invoices, or challans through the public Supabase API. **Without these policies, the My Account page will appear empty even when data exists.** Apply the following (these assume RLS is enabled on each table; enable it if not):

```sql
-- A) customers: a logged-in user can read & update their own row (matched by email)
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "customers_self_read"
  ON public.customers FOR SELECT
  TO authenticated
  USING (lower(email) = lower(auth.jwt() ->> 'email'));

CREATE POLICY "customers_self_update"
  ON public.customers FOR UPDATE
  TO authenticated
  USING  (lower(email) = lower(auth.jwt() ->> 'email'))
  WITH CHECK (
    lower(email) = lower(auth.jwt() ->> 'email')
    AND category = 'B2C'                         -- prevent self-promotion to B2B
  );

-- B) customers: a logged-in user can insert their own row on first signup (B2C only)
CREATE POLICY "customers_self_insert"
  ON public.customers FOR INSERT
  TO authenticated
  WITH CHECK (
    lower(email) = lower(auth.jwt() ->> 'email')
    AND category = 'B2C'
  );

-- C) sales_orders / invoices / delivery_challans: read your own
ALTER TABLE public.sales_orders     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_challans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "sales_orders_self_read" ON public.sales_orders FOR SELECT TO authenticated
  USING (customer_id IN (
    SELECT id FROM public.customers WHERE lower(email) = lower(auth.jwt() ->> 'email')
  ));

CREATE POLICY "invoices_self_read" ON public.invoices FOR SELECT TO authenticated
  USING (customer_id IN (
    SELECT id FROM public.customers WHERE lower(email) = lower(auth.jwt() ->> 'email')
  ));

CREATE POLICY "delivery_challans_self_read" ON public.delivery_challans FOR SELECT TO authenticated
  USING (customer_id IN (
    SELECT id FROM public.customers WHERE lower(email) = lower(auth.jwt() ->> 'email')
  ));

-- D) customer_rate_cards: a B2B customer can read their own rate cards
ALTER TABLE public.customer_rate_cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "rate_cards_self_read" ON public.customer_rate_cards FOR SELECT TO authenticated
  USING (customer_id IN (
    SELECT id FROM public.customers WHERE lower(email) = lower(auth.jwt() ->> 'email')
  ));

-- E) products / product_web_meta / product_variants / settings:
--    public read for everyone (anon + authenticated).
ALTER TABLE public.products         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_web_meta ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings         ENABLE ROW LEVEL SECURITY;

CREATE POLICY "products_public_read"      ON public.products         FOR SELECT TO anon, authenticated USING (is_active = true);
CREATE POLICY "web_meta_public_read"      ON public.product_web_meta FOR SELECT TO anon, authenticated USING (is_published = true);
CREATE POLICY "variants_public_read"      ON public.product_variants FOR SELECT TO anon, authenticated USING (is_active = true);
CREATE POLICY "settings_public_read"      ON public.settings         FOR SELECT TO anon, authenticated USING (true);

-- F) inquiry_leads: anyone can submit an inquiry
ALTER TABLE public.inquiry_leads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "inquiry_leads_public_insert" ON public.inquiry_leads
  FOR INSERT TO anon, authenticated WITH CHECK (true);

-- G) ERP-only tables: keep them locked down. (No website policy needed.)
--    user_profiles, suppliers, expenses, payments, journal_entries,
--    ledger_entries, purchase_*, godowns, dispatches, drop_shipments,
--    crm_*, automation_rules, vp_*  ← all stay ERP-only with no website RLS.
```

### 3.3 Auto-create customer row on website signup (recommended)

The website already attempts an upsert into `customers` after signup. If RLS blocks it, that's fine — but the most reliable path is a backend trigger so **every new auth user gets a `customers` row automatically**:

```sql
CREATE OR REPLACE FUNCTION public.create_customer_for_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.customers (name, email, phone, city, category, is_active)
  VALUES (
    COALESCE(NEW.raw_user_meta_data ->> 'name', split_part(NEW.email, '@', 1)),
    lower(NEW.email),
    NULLIF(NEW.raw_user_meta_data ->> 'phone', ''),
    NULLIF(NEW.raw_user_meta_data ->> 'city', ''),
    'B2C',
    true
  )
  ON CONFLICT ((lower(email))) DO NOTHING;
  RETURN NEW;
END $$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.create_customer_for_new_user();
```

Requires the unique email index from §3.1.

---

## 4. What needs ERP team action — Phase 2 (catalog quality)

### 4.1 Publish more `product_web_meta` rows — CRITICAL

**Live finding:** 90 active products in `products`, but **only 1 row in `product_web_meta` is published** (slug `w-ling-bhairavi-big-2feet`).

This means:
- **89 of 90 products** have no slug, no Vastu metadata, no tagline, no placement note.
- The website's slug-based URL (`/products/<slug>`) only works for that 1 product. The other 89 fall back to UUID URLs and look bare.

**Action:** for every product you want visible on the website, add one row to `product_web_meta`:

```sql
INSERT INTO public.product_web_meta
  (product_id, slug, tagline, vastu_direction, vastu_benefit,
   placement_note, where_to_use, expected_results, is_published)
VALUES
  ('<product uuid>', 'parad-shivling',
   'Sacred mercury Shivling for divine energy',
   ARRAY['North-East','East'],
   ARRAY['Removes negative energy','Brings prosperity'],
   'Place on a clean copper plate',
   'Pooja room or NE corner of home',
   'Peace, prosperity, spiritual upliftment',
   true);
```

Slugs must be **unique** and lowercase-kebab-case.

### 4.2 Product image coverage

**Live finding:** the live catalog has 90 active products. The website filters on `image_url IS NOT NULL` for the home-page featured grid. Make sure your hero products have `products.image_url` populated; product detail pages also show only `image_url` (the website does not currently use a multi-image gallery — `products.images` and `product_images` table do **not** exist in this DB).

### 4.3 `products.direction` consistency (optional)

`products.direction` exists but is unused by the website (currently `null` for the test product). The website uses `product_web_meta.vastu_direction` (an array, normalised) instead, so you can treat `products.direction` as a freeform ERP-only note.

### 4.4 Category names

**Live finding:** active products break down as: Vastu Items (73), Astro Products (8), Healing Items (3). The website's category filter is hard-coded to exactly these three names — please keep using these spellings. If you ever rename or add a category, ping us so the filter list stays in sync.

---

## 5. What needs ERP team action — Phase 3 (B2B pricing)

### 5.1 Mark B2B customers correctly

**Live finding:** the seed test customer is misconfigured. `customer_rate_cards` has 1 active row pointing at customer "B2B Test Customer" with rate 21,700 (vs selling_price 31,000) — but **that customer's `category` is `'B2C'`**, so the website logic correctly ignores the rate card and shows ₹31,000.

**Action — fix the seed before testing the site:**
```sql
UPDATE public.customers
SET category = 'B2B'
WHERE email = 'b2btest@heer.test';
```

After this, signing in as `b2btest@heer.test` (once you create that auth user) and viewing the "W ling Bhairavi Big 2Feet" product should show ₹21,700 with a "B2B" badge instead of ₹31,000.

### 5.2 Adding more rate cards

For each (B2B customer, product) pair where you want a special price, insert one row:
```sql
INSERT INTO public.customer_rate_cards (customer_id, product_id, rate, effective_from, is_active)
VALUES ('<customer uuid>', '<product uuid>', 1850.00, CURRENT_DATE, true);
```

`effective_from` and `effective_to` are honored by the website — an expired rate card automatically reverts to `selling_price`.

### 5.3 The other "rate" tables — leave them as ERP-internal

The DB also has `customer_last_rates` (empty), `customer_product_last_rates` (3 rows), `customer_rates` (empty), and `transaction_rates` (empty). The website does **not** read any of these — they look like ERP tracking tables for "what rate did this customer last pay". `customer_rate_cards` is the only one that drives website pricing.

---

## 6. What needs ERP team action — Phase 4 (sales fulfilment, when shopping cart goes live)

When a website customer eventually places an order (Shopping Mode = on), the website will insert a `sales_orders` row + `sales_order_items` rows linked to the customer. To allow this:

```sql
CREATE POLICY "sales_orders_self_insert" ON public.sales_orders
  FOR INSERT TO authenticated
  WITH CHECK (
    customer_id IN (
      SELECT id FROM public.customers WHERE lower(email) = lower(auth.jwt() ->> 'email')
    )
    AND status IN ('pending', 'draft')   -- customer can only create draft/pending orders
  );

ALTER TABLE public.sales_order_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "sales_order_items_self_insert" ON public.sales_order_items
  FOR INSERT TO authenticated
  WITH CHECK (
    sales_order_id IN (
      SELECT so.id FROM public.sales_orders so
      JOIN public.customers c ON c.id = so.customer_id
      WHERE lower(c.email) = lower(auth.jwt() ->> 'email')
    )
  );

CREATE POLICY "sales_order_items_self_read" ON public.sales_order_items
  FOR SELECT TO authenticated
  USING (
    sales_order_id IN (
      SELECT so.id FROM public.sales_orders so
      JOIN public.customers c ON c.id = so.customer_id
      WHERE lower(c.email) = lower(auth.jwt() ->> 'email')
    )
  );
```

ERP staff still own all writes for `confirmed`, `shipped`, etc. status changes — the customer can't promote their own order. `so_number` is already being generated by your ERP for the manual orders, so make sure your `so_number` generator can also handle website-originated INSERTs (or generate it with a `BEFORE INSERT` trigger).

---

## 7. The B2B test scenario already seeded

These rows exist in your live DB and form a complete end-to-end B2B test:

- **Test customer** (`customers`):
  - `id`: `e93e49d8-6dfa-4910-a66e-d3a00b46d48d`
  - `name`: "B2B Test Customer", `email`: `b2btest@heer.test`, `phone`: `+919999999999`
  - `category`: **`B2C` — needs to be changed to `B2B`** (see §5.1)
- **Test product** (`products`): `c8a17162-7544-419a-aab8-36d5c8fac544` — "W ling Bhairavi Big 2Feet", selling_price ₹31,000, has image, `stock_quantity = 0` (consider topping up if you want to test cart flows later).
- **Test web meta** (`product_web_meta`): slug `w-ling-bhairavi-big-2feet`, `is_published = true`. The product is reachable on the website at `/products/w-ling-bhairavi-big-2feet`.
- **Test rate card** (`customer_rate_cards`): rate ₹21,700, `effective_from` 2026-05-02, `effective_to` null, `is_active = true`.

After you apply §5.1 + the §3.2 RLS policies + create an auth user for `b2btest@heer.test`, signing in on the website should show ₹21,700 with a "B2B" badge on this product page (and on /products & home grid since the website fetches B2B rates for visible products too).

---

## 8. Quick verification checklist for the ERP team

After Phase 1 + Phase 2 + the §5.1 seed fix:

1. Sign up a new test customer on the website.
2. Confirm a `customers` row appears for that email (via the trigger from §3.3).
3. Promote them to B2B in the ERP (`UPDATE customers SET category='B2B' WHERE email='…'`) and add 1–2 rows to `customer_rate_cards`.
4. Log in on the website → product cards & detail pages should show the B2B rate with a "B2B" badge.
5. Create a test sales_order + invoice + delivery_challan in the ERP for that customer → My Account should show all three under the right tabs.

Once that round-trip works, the website is fully wired into the ERP.

---

## What we explicitly do NOT need from the backend

- ❌ A separate `website_users` / `customer_profiles` table — `customers` is the single source of truth.
- ❌ GST capture or display anywhere on the website (the `gstin` column on `customers` stays for ERP invoicing only).
- ❌ A `pending_b2b` flag — B2B is granted by ERP staff updating `customers.category`, not by the customer self-applying.
- ❌ Any `get_b2b_rate` RPC — the website queries `customer_rate_cards` directly.
- ❌ Anything in `user_profiles` — that table is for ERP staff/admin only and the website never touches it.
- ❌ A `product_images` table or `products.images / specs / tags / short_description / show_on_website` columns — these don't exist in the live DB and the website does not depend on them. Single `products.image_url` is enough.
