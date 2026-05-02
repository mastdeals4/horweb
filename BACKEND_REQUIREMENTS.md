# House of Remedies — Website ↔ ERP Backend Requirements

This document is the handoff between the customer-facing website (this repo) and the existing Supabase ERP project (`gtyxjbpbsvzdqfiamnvh`). It tells the ERP backend team **exactly what the website needs from the database** so the site can light up end-to-end.

> **Important: this website does NOT collect or display GST numbers.** The `customers.gstin` column already exists in the DB and is used by ERP invoicing — we just don't surface it on the website.

---

## 1. The big picture (read this first)

The website does **not** create its own customer/profile table. It uses what's already in the ERP:

| Concern | Source of truth | Linked by |
|---|---|---|
| Auth (email + password) | `auth.users` (Supabase Auth) | — |
| Customer profile (name, phone, address, B2B/B2C) | `public.customers` | `customers.email == auth.users.email` |
| Catalog | `public.products` (+ `product_web_meta`, `product_images`, `product_variants`) | — |
| B2B per-customer pricing | `public.customer_rate_cards` | `(customer_id, product_id)` |
| Orders shown in My Account | `public.sales_orders` | `customer_id` |
| Invoices shown in My Account | `public.invoices` | `customer_id` |
| Deliveries shown in My Account | `public.delivery_challans` | `customer_id` |
| Inquiry leads | `public.inquiry_leads` | `email` |
| Shopping mode toggle | `public.settings` row `key='shopping_mode'`, `value='on'`/`off` | — |

**`public.user_profiles` is for ERP staff/admin only** (admin, staff roles). The website intentionally does **not** read or write it.

---

## 2. What's already correct in the database — no action needed

These are already in place and the website is coded against them:

- ✅ `customers` has every field the website needs: `id, name, email, phone, alt_phone, address, address2, city, state, pincode, gstin, category, is_active, created_at, updated_at`
- ✅ `customers.category` is the B2B/B2C flag — values seen in the data are `"B2B"` and `"B2C"`. The website treats `category === "B2B"` as B2B.
- ✅ `customer_rate_cards` exists with `id, customer_id, product_id, rate, is_active, created_at, updated_at`
- ✅ `sales_orders`, `invoices`, `delivery_challans` all link to `customers` via `customer_id` and have an `is_b2b` flag
- ✅ `settings` row `key='shopping_mode'` is currently `'on'`
- ✅ `inquiry_leads` table exists with the columns the inquiry form posts (`name, phone, email, product_id, product_name, message, status, source`)

---

## 3. What needs ERP team action — Phase 1 (must-have, blocking)

### 3.1 RLS policies — let signed-in customers read their own data

Right now, anonymous and authenticated users probably can't read their own customer row, orders, invoices, or challans through the public Supabase API. Add the following RLS policies (these assume RLS is enabled on each table; enable it if not):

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
    AND category IN ('B2C')                      -- prevent self-promotion to B2B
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

-- E) products / product_web_meta / product_variants / product_images / settings:
--    public read for everyone (anon + authenticated). Adjust if you want stricter.
ALTER TABLE public.products         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_web_meta ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings         ENABLE ROW LEVEL SECURITY;

CREATE POLICY "products_public_read"      ON public.products         FOR SELECT TO anon, authenticated USING (is_active = true);
CREATE POLICY "web_meta_public_read"      ON public.product_web_meta FOR SELECT TO anon, authenticated USING (is_published = true);
CREATE POLICY "variants_public_read"      ON public.product_variants FOR SELECT TO anon, authenticated USING (is_active = true);
CREATE POLICY "product_images_public_read" ON public.product_images  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "settings_public_read"      ON public.settings         FOR SELECT TO anon, authenticated USING (true);

-- F) inquiry_leads: anyone can submit an inquiry
ALTER TABLE public.inquiry_leads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "inquiry_leads_public_insert" ON public.inquiry_leads
  FOR INSERT TO anon, authenticated WITH CHECK (true);
```

**Without these policies the My Account page will show empty Orders/Invoices/Deliveries even when data exists.**

### 3.2 Auto-create customer row on website signup (recommended)

The website already attempts an upsert into `customers` after signup. If RLS blocks it, that's fine — but to be robust, add a trigger so that **every new auth user gets a `customers` row automatically**:

```sql
CREATE OR REPLACE FUNCTION public.create_customer_for_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.customers (name, email, phone, city, category, is_active)
  VALUES (
    COALESCE(NEW.raw_user_meta_data ->> 'name', split_part(NEW.email, '@', 1)),
    NEW.email,
    NULLIF(NEW.raw_user_meta_data ->> 'phone', ''),
    NULLIF(NEW.raw_user_meta_data ->> 'city', ''),
    'B2C',
    true
  )
  ON CONFLICT (email) DO NOTHING;
  RETURN NEW;
END $$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.create_customer_for_new_user();
```

> Requires a unique index on `customers.email` for the `ON CONFLICT (email)` to work:
> `CREATE UNIQUE INDEX IF NOT EXISTS customers_email_unique_idx ON public.customers (lower(email)) WHERE email IS NOT NULL;`

---

## 4. What needs ERP team action — Phase 2 (catalog quality)

The product catalog drives the entire site. These are non-blocking but the site will look thin without them.

### 4.1 Fill `product_web_meta` for every product you want to show

The website prefers slug-based URLs (`/products/<slug>`) and reads tagline / Vastu metadata from `product_web_meta`. For each product to appear nicely on the site:

```sql
INSERT INTO public.product_web_meta
  (product_id, slug, tagline, vastu_direction, vastu_benefit,
   placement_note, where_to_use, expected_results, is_published)
VALUES
  ('<product uuid>', 'parad-shivling',
   'Sacred mercury Shivling for divine energy',
   ARRAY['North East','East'],
   ARRAY['Removes negative energy','Brings prosperity'],
   'Place on a clean copper plate',
   'Pooja room or NE corner of home',
   'Peace, prosperity, spiritual upliftment',
   true);
```

Slugs must be **unique** and lowercase-kebab-case. The website falls back to UUID-as-slug if no `product_web_meta` row exists, but the URL will be ugly.

### 4.2 Optional product columns the website already reads

The website's TypeScript types include the following optional product columns. Add them if you want richer product pages:

```sql
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS short_description TEXT,
  ADD COLUMN IF NOT EXISTS images            TEXT[],     -- gallery URLs
  ADD COLUMN IF NOT EXISTS specs             JSONB,       -- {"weight": "350g", "material": "Brass"}
  ADD COLUMN IF NOT EXISTS tags              TEXT[],
  ADD COLUMN IF NOT EXISTS show_on_website   BOOLEAN DEFAULT true;
```

If you add `show_on_website`, also tighten the RLS read policy:

```sql
DROP POLICY IF EXISTS "products_public_read" ON public.products;
CREATE POLICY "products_public_read" ON public.products
  FOR SELECT TO anon, authenticated
  USING (is_active = true AND COALESCE(show_on_website, true) = true);
```

### 4.3 Vastu direction cleanup (optional)

`products.direction` already exists but the values in your data are inconsistent (`"North "`, `"south west "`, `"WEST"`, `"North East"`, etc.). The cleaner long-term fix is to use `product_web_meta.vastu_direction` (an array, normalised) for everything that drives the website, and treat `products.direction` as a freeform ERP note. The website is already wired to `product_web_meta.vastu_direction`.

---

## 5. What needs ERP team action — Phase 3 (B2B pricing)

`customer_rate_cards` is currently empty. For B2B pricing to show on the website:

1. In the ERP, mark customers as B2B by setting `customers.category = 'B2B'`.
2. For each (B2B customer, product) pair where you want a special price, insert one row:
   ```sql
   INSERT INTO public.customer_rate_cards (customer_id, product_id, rate, is_active)
   VALUES ('<customer uuid>', '<product uuid>', 1850.00, true);
   ```
3. The website logic:
   - If the logged-in customer's `category = 'B2B'` **and** there's an active rate card for the product → show the rate card price with a "B2B" badge.
   - Otherwise → show `products.selling_price`.

No RPC is needed — the website queries `customer_rate_cards` directly with the customer's id and the product id.

---

## 6. What needs ERP team action — Phase 4 (sales fulfilment)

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

CREATE POLICY "sales_order_items_self_insert" ON public.sales_order_items
  FOR INSERT TO authenticated
  WITH CHECK (
    sales_order_id IN (
      SELECT so.id FROM public.sales_orders so
      JOIN public.customers c ON c.id = so.customer_id
      WHERE lower(c.email) = lower(auth.jwt() ->> 'email')
    )
  );

-- Items read policy so the customer can see their own order's items
ALTER TABLE public.sales_order_items ENABLE ROW LEVEL SECURITY;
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

ERP staff still own all writes for `confirmed`, `shipped`, etc. status changes — the customer can't promote their own order.

---

## 7. Quick verification checklist for the ERP team

After you apply Phase 1 + Phase 2:

1. Sign up a test customer on the website.
2. Confirm a `customers` row appears for that email (via the trigger).
3. Promote the customer to B2B in the ERP (`UPDATE customers SET category='B2B' WHERE email='…'`) and add 1–2 rows to `customer_rate_cards`.
4. Log in on the website with that account → product cards & detail pages should show the B2B rate with a "B2B" badge.
5. Create a test sales_order + invoice + delivery_challan in the ERP for that customer → My Account should show all three under the right tabs.

Once that round-trip works, the website is fully wired into the ERP.

---

## What we explicitly do NOT need from the backend

- ❌ A separate `website_users` / `customer_profiles` table — the existing `customers` table is the single source of truth.
- ❌ GST capture or display anywhere on the website (the `gstin` column on `customers` stays for ERP invoicing only).
- ❌ A `pending_b2b` flag — B2B is granted by ERP staff updating `customers.category`, not by the customer self-applying.
- ❌ Any `get_b2b_rate` RPC — the website queries `customer_rate_cards` directly.
- ❌ Anything in `user_profiles` — that table is for ERP staff/admin only and the website never touches it.
