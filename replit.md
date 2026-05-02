# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM (API server) + Supabase (frontend)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Artifacts

### heer-website (/)
- **Framework**: React + Vite + Tailwind CSS v4
- **Database**: Supabase (direct client, no API server)
- **Auth**: Supabase Auth via `AuthContext`
- **Routing**: `react-router-dom` v7
- **State**: React Context (`ShoppingModeContext`, `AuthContext`)
- **UI**: Custom components built on Radix UI primitives (shadcn-style)

#### Pages
- `/` — Home: hero, trust bar, 6-category grid, featured products, how-it-works, vastu directions, Prachi bio
- `/products` — Filterable product listing (category, direction, benefit filters + search, URL param sync)
- `/products/:slug` — Product detail: 2-col layout, tabs (where-to-use/results/placement), price block, inquiry modal
- `/vastu-guide` — 8 expandable direction accordion cards + FAQ accordion
- `/login` — Two-tab login/register with Supabase Auth; GST → pending_b2b flag
- `/account` — Protected route: profile, inquiry history, order history (shopping mode aware)

#### Shared Components
- `Layout` — wraps all pages (Navbar + Footer + WhatsApp sticky button)
- `Navbar` — sticky top nav with logo, links, auth state, mobile menu
- `Footer` — branded footer with quick links and contact
- `WhatsAppButton` — sticky bottom-right green button linking to wa.me/918275267680
- `InquiryModal` — saves to `inquiry_leads` + redirects to WhatsApp with pre-filled message
- `ProductCard` — Shopping Mode-aware product card with price display and CTA logic

#### Key Business Logic
- **Shopping Mode**: fetched from `settings.shopping_mode` in Supabase; cached 60s
- **Price display**: OFF = no prices; ON + B2C = `selling_price`; ON + B2B = `customer_rate_cards` rate or "Contact for Price"
- **B2B detection**: via `user_profiles.customer_type === "B2B"` from AuthContext

#### Supabase Tables Used
`products`, `product_web_meta`, `product_variants`, `customers`, `customer_rate_cards`, `settings`, `inquiry_leads`, `sales_orders`, `user_profiles`
