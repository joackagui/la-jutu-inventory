# Database

Postgres on Supabase. The schema lives in [`supabase/migrations/`](../supabase/migrations) and the TypeScript types in [`src/lib/database.types.ts`](../src/lib/database.types.ts) are generated from it.

## Entity-relationship diagram

```mermaid
erDiagram
  categories ||--o{ products : contains
  products ||--|{ variants : "sold in"
  variants |o--o{ stock_movements : "history of"
  auth_users |o--o{ stock_movements : "made by"

  categories {
    text id PK "jam, dried_fruit, fruit_leather, fruit_pulp, honey"
    text name "shown in the UI"
    text accent_color "#RRGGBB"
    text default_unit "g, ml or unidades"
    numeric_array quick_sizes
    boolean is_special
    int sort_order
  }
  products {
    uuid id PK
    text category_id FK
    text name
    text sweetener "brown_sugar, white_sugar, stevia, none"
    text color "#RRGGBB label colour"
    text photo_path "Storage object, nullable"
    text note "nullable"
    boolean active "false = in the trash"
    int sort_order
    timestamptz created_at
    timestamptz updated_at
  }
  variants {
    uuid id PK
    uuid product_id FK
    numeric quantity "> 0"
    text unit "g, ml or unidades"
    numeric price_bs "numeric(8,2), >= 0"
    int stock ">= 0"
    int sort_order
  }
  stock_movements {
    bigint id PK
    uuid variant_id FK "nullable"
    int delta
    int resulting_stock
    uuid user_id FK "nullable"
    timestamptz created_at
  }
  settings {
    boolean id PK "always true: a single row"
    text owner_name
    text whatsapp "591 + 8 digits"
    text facebook
    text_array delivery_points
    text catalog_message
  }
  auth_users {
    uuid id PK
    jsonb raw_user_meta_data "display_name"
  }
```

## Tables

### `categories`

The five fixed categories. `id` is limited to `jam`, `dried_fruit`, `fruit_leather`, `fruit_pulp` and `honey` by a check constraint; the UI names live in `name`.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `text` PK | One of the five ids above |
| `name` | `text` | Spanish name shown to the user |
| `accent_color` | `text` | `#RRGGBB` (checked) |
| `default_unit` | `text` | `g`, `ml` or `unidades` (checked); new sizes start with it |
| `quick_sizes` | `numeric[]` | Quantity shortcuts in the product form, editable in Settings |
| `is_special` | `boolean` | Honey is shown as "Especial" |
| `sort_order` | `int` | Display order |

### `products`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | `gen_random_uuid()` |
| `category_id` | `text` FK → `categories` | `on delete restrict` |
| `name` | `text` | Not blank (checked) |
| `sweetener` | `text` | `brown_sugar`, `white_sugar`, `stevia` or `none` (checked). The app defaults to `brown_sugar` for jams and `none` for the rest |
| `color` | `text` | Label colour, `#RRGGBB` (checked) |
| `photo_path` | `text` | Object path in the private `products` Storage bucket |
| `note` | `text` | Optional, e.g. "Mantener congelada" |
| `active` | `boolean` | `false` means the product is in the trash (soft delete) |
| `sort_order` | `int` | |
| `created_at`, `updated_at` | `timestamptz` | `updated_at` is maintained by a trigger |

**Unique partial index** `products_active_name_sweetener_key` on `(category_id, name, sweetener) where active`: two active products can't share a name and sweetener within a category, but a deleted one doesn't block a new one, and "Frutilla" with brown sugar can coexist with "Frutilla" with stevia.

### `variants`

The sizes a product is sold in.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `product_id` | `uuid` FK → `products` | `on delete cascade` |
| `quantity` | `numeric` | `> 0` |
| `unit` | `text` | `g`, `ml` or `unidades` |
| `price_bs` | `numeric(8,2)` | `>= 0`; money is never stored as text or float |
| `stock` | `int` | `>= 0` |
| `sort_order` | `int` | |

Unique on `(product_id, quantity, unit)`.

### `stock_movements`

An append-only history written by a trigger; clients can only read it.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `bigint` identity PK | |
| `variant_id` | `uuid` FK → `variants` | `on delete set null`: history survives a permanent delete |
| `delta` | `int` | Change applied (e.g. `+1`, `-1`, or the full stock on insert) |
| `resulting_stock` | `int` | Stock after the change |
| `user_id` | `uuid` FK → `auth.users` | Defaults to `auth.uid()`; `on delete set null` |
| `created_at` | `timestamptz` | |

### `settings`

A single row (the primary key is a boolean that must be `true`) with the business details used by the PDF and the WhatsApp link. It is filled in from the app's first-run screen and from Settings; no migration or source file holds real values.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `boolean` PK | Always `true` |
| `owner_name` | `text` | Shown in the catalogue and in the default WhatsApp message |
| `whatsapp` | `text` | `591` + 8 digits, validated in the app |
| `facebook` | `text` | Optional |
| `delivery_points` | `text[]` | At least one, validated in the app |
| `catalog_message` | `text` | Optional; `null` means the default text with the owner's name |

## Functions

| Function | Security | Callable by | What it does |
| --- | --- | --- | --- |
| `change_stock(variant_id uuid, delta int) → int` | invoker | `authenticated` | Atomically adds `delta` to a variant's stock with a floor of 0 (`greatest(stock + delta, 0)`) and returns the new stock. Raises `P0002` if the variant doesn't exist. Because it runs as the caller, RLS still applies. |
| `stock_history(before_id bigint, max_rows int) → table` | **definer** | `authenticated` | Returns movements with product name, size and the user's display name, newest first, keyset-paginated by `id` and capped at 200 rows. It needs `security definer` because clients can't read `auth.users`. Movements of variants that were permanently deleted are left out. `search_path` is pinned to `''`. |
| `keep_alive() → int` | invoker | `anon` only | `select 1`, nothing else. The target of the keep-alive workflow; it reads no table. |
| `touch_updated_at()` | invoker | trigger | Sets `products.updated_at = now()`. |
| `log_stock_movement()` | definer | trigger | Writes a `stock_movements` row whenever a variant is inserted or its stock changes. `security definer` lets it insert even though clients have no insert policy on that table. |

Trigger functions return `trigger` and can't be called through the REST API.

## Triggers

| Trigger | On | Function |
| --- | --- | --- |
| `products_updated_at` | `before update` on `products` | `touch_updated_at()` |
| `variants_stock_movement` | `after insert or update of stock` on `variants` | `log_stock_movement()` |

## Security model

- **RLS on every table.** Policies grant the `authenticated` role full access to `categories`, `products`, `variants` and `settings`, and read-only access to `stock_movements`. All writes to the history go through the trigger.
- **`anon` has no table access at all.** Privileges on every table were revoked from `anon`, so the public key, which ships inside the front-end bundle, can't read or write any data. The only thing it can do is call `keep_alive()`.
- **Sign-up is disabled.** Supabase Auth has public sign-up turned off (`disable_signup: true`), so having the public key isn't enough to create an account. Users are created by the project owner from the Supabase dashboard (see [DEPLOYMENT.md](DEPLOYMENT.md#users)).
- **Functions:**
  - `security definer` functions pin `search_path = ''` and use fully qualified names.
  - Execute permission is revoked from `public` and `anon` unless it is needed.
  - `stock_history` exposes only a display name, never e-mail addresses.
- **Storage.** Product photos live in a private `products` bucket that accepts only JPEG, PNG and WebP up to 2 MB, readable and writable only by `authenticated`. The app uses signed URLs that expire after an hour.
- **Validation in two places.** The app validates for friendly messages; the database enforces the same rules with check constraints, so bad data can't get in through the API either.

The model is simple on purpose: every signed-in user is a trusted member of the family business, with the same permissions.

## Creating a migration

1. Add a file to `supabase/migrations/` named `YYYYMMDDHHMMSS_short_description.sql`, with a timestamp later than the last one. Write it in English, with a comment explaining why.
2. Make it safe to run once on the live database:
   - Add constraints only after cleaning up the data they would reject.
   - Revoke `execute` from `public, anon` on new functions and grant only what is needed.
   - Enable RLS on any new table, with explicit policies.
3. Apply it, with the Supabase CLI (`supabase db push`) or the dashboard's SQL editor.
4. Regenerate the types (`supabase gen types typescript --project-id <ref> > src/lib/database.types.ts`, or the MCP `generate_typescript_types` tool) and fix any TypeScript errors.
5. Never put real business data in a migration: `settings` is filled in from the app.
