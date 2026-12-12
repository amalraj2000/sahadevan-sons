# Sahadevan & Sons — WhatsApp ordering app

Mobile-first, Instamart-style grocery ordering for a local supermarket.
Customers browse categories/products → open a product page → add to cart → sign in with **just their mobile number** → pick/enter an address → **Place order**.
Orders are stored in the database; the order page also offers an optional "send this order on WhatsApp" button. No online payments.
Admins manage everything at `/admin` (left sidebar: Dashboard, Orders, Customers, Categories, Products, Settings, Admins — all list views are tables).

> **Customer sign-in is phone-number only (no OTP).** Anyone who knows a number can sign in as that customer and see their saved addresses/orders. This was the requested trade-off for simplicity; to harden it, add an SMS/WhatsApp OTP step in `loginCustomerAction` (`app/customer-actions.ts`) before `createCustomerSession`.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind 4 · Turso/libSQL (`@libsql/client`, plain SQL migrations) · jose (signed HTTP-only session cookie) · bcryptjs · zod · vitest.

## Local development

```bash
npm install
cp .env.example .env.local        # fill in values (see below)
npm run db:migrate                # creates tables
npm run admin:create              # creates the first Super Admin from SETUP_ADMIN_* env vars
npm run db:seed-sample            # OPTIONAL: clearly-marked SAMPLE products for development
npm run dev                       # http://localhost:3000   (admin: /admin)
npm test                          # cart, checkout/WhatsApp, access-control tests
```

For a throw-away local database use `TURSO_DATABASE_URL=file:local.db` (no token needed).

### Environment variables (server-side only — nothing is `NEXT_PUBLIC_`)

| Variable | Purpose |
|---|---|
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | Turso database. `turso db create sahadevan && turso db show sahadevan --url && turso db tokens create sahadevan` |
| `SESSION_SECRET` | 32+ random chars (`openssl rand -base64 48`) signing admin session cookies |
| `SETUP_ADMIN_NAME/EMAIL/PASSWORD` | Used **only** by `npm run admin:create` |
| `DEFAULT_WHATSAPP_NUMBER` | Optional fallback if no number is saved in Admin → Settings |

### First Super Admin
1. Put `SETUP_ADMIN_NAME`, `SETUP_ADMIN_EMAIL`, `SETUP_ADMIN_PASSWORD` (10+ chars, letters+numbers) in `.env.local` (or export them in your shell).
2. `npm run admin:create` — hashes the password with bcrypt and inserts a Super Admin. It refuses to run if a Super Admin already exists.
3. **Delete the `SETUP_ADMIN_*` values** afterwards. Sign in at `/admin/login`, then add other admins under *Admins*.
4. Go to **Admin → Settings** and enter the shop's WhatsApp number (digits with country code, e.g. `919876543210`). Ordering is disabled until a number is set.

## Deploy to Vercel
1. Push to GitHub, import the repo in Vercel.
2. Add `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `SESSION_SECRET` (and optionally `DEFAULT_WHATSAPP_NUMBER`) in Project → Environment Variables.
3. Run migrations and create the admin once from your machine against the production DB (put the production values in `.env.local`, run `npm run db:migrate && npm run admin:create`, then remove them).
4. Deploy. No build-time database access is needed (all data pages are dynamic).

## How it works
- **Catalogue:** `/` reads active products/categories through `ProductService`-style repositories (`lib/products`). UI never imports Turso code. `lib/products/external.ts` holds the future external-API adapter interface and a tested `planSync()` (match by `external_product_id` only, respect `locked_fields` overrides, never overwrite images with blanks, report price changes, deactivate rather than delete missing items). No external calls are made today.
- **Cart:** client state + `localStorage`; prices stored as integer paise; Indian number formatting.
- **Place order:** the server action `placeOrderAction` (signed-in customers only) re-reads products from the DB, rejects unavailable/changed-price/over-stock items (updating the cart for the customer), applies the optional delivery charge/minimum from Settings, then stores the order and item price snapshots in `orders` / `order_items` (tracked stock is decremented; cancelling restores it). The client-sent total is never used. Customers can only read their own orders/addresses. Admins move orders through New → Confirmed → Packed → Out for delivery → Delivered, or Cancelled.
- **Auth:** HS256 JWT in an HTTP-only, SameSite=Lax, Secure (prod) cookie. Every request re-loads the admin from the DB (deactivation/role changes/password changes take effect immediately via `session_version`). `proxy.ts` is only an optimistic redirect; every admin page and **every server action** re-checks permissions (`requireAdminPage` / `requireAdminAction`). Server Actions also get Next.js's built-in Origin check (CSRF).
- **Roles:** `super_admin` (everything) and `admin` (products/categories; settings only if `can_edit_settings` is granted). The last active Super Admin cannot be deactivated or demoted (enforced atomically in SQL). Admin accounts are deactivated, not deleted.
- **Rate limiting:** DB-backed fixed windows for login (per IP and per account), password checks and ordering.
- **Images:** paste an https URL or upload JPG/PNG/WebP ≤ 1 MB (magic-byte checked, stored in the `images` table and served from `/img/:id`). Only `http(s)` and `/img/:id` URLs are accepted.

## Notes
- Sample products created by `db:seed-sample` are flagged `SAMPLE` in the shop and admin; the prices are placeholders, not real inventory.
- Reset a forgotten Super Admin password: another Super Admin can reset it from *Admins*; if none, run `FORCE=1 npm run admin:create` with a new email.
