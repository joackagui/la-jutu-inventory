# Design decisions

Short records of the choices that shape the project: the context, what was decided, and what it costs.

## 1. A PWA instead of a native app

- **Context:** the owner uses an Android phone, the family also uses iPhones and laptops, and there is no budget or patience for app-store reviews.
- **Decision:** ship a web app that installs from the browser (`vite-plugin-pwa`), with an app icon and a standalone window.
- **Consequences:**
  - One codebase for every device, and updates reach everyone on the next open.
  - Installing on iPhone takes a few manual steps ("Agregar a inicio"); the user guide explains them.
  - There is no reliable background work or push, which this app doesn't need.

## 2. Supabase with RLS, no back-end of our own

- **Context:** the app needs auth, a relational database and photo storage, for one family, at no monthly cost.
- **Decision:** the browser talks directly to Supabase. Authorisation is enforced by Postgres row-level security and a few SQL functions, instead of an API server.
- **Consequences:**
  - Nothing to host or patch besides static files.
  - Security rules live next to the data.
  - The public key ships in the bundle, so `anon` must have no table privileges and sign-up must stay disabled. Both are true and documented in [DATABASE.md](DATABASE.md#security-model).

## 3. Stock changes through an atomic RPC, history through a trigger

- **Context:** two people may tap + or − on the same product at the same time, often on a slow connection.
- **Decision:**
  - `change_stock(variant_id, delta)` applies a relative change in one `UPDATE … SET stock = greatest(stock + delta, 0)`.
  - A trigger writes every change to `stock_movements`.
  - The UI updates optimistically and, on failure, reverts only the failed tap.
- **Consequences:**
  - No lost updates, and stock never goes negative.
  - The history can't be skipped or forged by a client: there is no insert policy on that table.

## 4. Soft delete with a trash

- **Context:** a person who is new to technology will delete things by accident, and product sizes and history are tedious to re-enter.
- **Decision:**
  - "Borrar" sets `products.active = false`, with an immediate "Deshacer".
  - Settings shows a trash where products can be recovered or deleted for good.
  - Creating a product that matches a deleted one offers to recover it instead.
- **Consequences:**
  - Nothing is lost by mistake.
  - Uniqueness had to become a partial index (`where active`) so a deleted product doesn't block its name.
  - Permanent deletion keeps the stock history (`on delete set null`), but hides it from the history view.

## 5. Sweetener as a field, not a note

- **Context:** the same fruit is sold with brown sugar, white sugar, stevia or no sweetener, and customers ask about it. Writing it in the free-text note was inconsistent.
- **Decision:**
  - A `sweetener` column with four values and a per-category default (jams: brown sugar; the rest: none).
  - It is part of the uniqueness key `(category_id, name, sweetener)`.
  - The inventory card shows a stamp only when the sweetener differs from the category default; the PDF always shows it.
- **Consequences:**
  - "Frutilla" with brown sugar and with stevia are separate products with their own sizes and stock.
  - The card stays uncluttered.

## 6. The PDF is generated in the browser with react-pdf

- **Context:**
  - The catalogue must reflect live stock and look like the brand.
  - It is sent through WhatsApp, so it has to be readable on a phone without zooming.
  - There is no server to render it on.
- **Decision:**
  - Build it with `@react-pdf/renderer` on a 405×720 pt (9:16) page.
  - Reuse the app's package illustrations through a small SVG → react-pdf converter, and embed the brand fonts as TTF files.
  - Preview it as page images rendered with `pdf.js`.
- **Consequences:**
  - The catalogue matches the app pixel for pixel and works offline once the code is loaded.
  - The PDF toolchain weighs about 1.9 MB, which is why it is lazy-loaded and left out of the PWA precache.
  - react-pdf can't draw SVG patterns or stroked text, so the gingham lid becomes a flat tint and the logo outline is faked with offset copies.

## 7. Lazy-loaded screens

- **Context:** the owner opens the app dozens of times a day to tap + / −, often on mobile data.
- **Decision:** keep the inventory in the main bundle. The product form, catalogue, settings and setup screens are `React.lazy` routes with a branded "Cargando…" fallback.
- **Consequences:**
  - The first screen is faster.
  - Each secondary screen shows a short loading state the first time it opens.

## 8. Code in English, UI in Bolivian Spanish

- **Context:** the user speaks Spanish, but the code should be readable by any developer and match library and framework conventions.
- **Decision:**
  - Identifiers, comments, file names, commits and the database schema are in English.
  - Every visible string (buttons, errors, category and fruit names, the PDF) is in Bolivian Spanish, written for someone who doesn't know technical terms.
  - A glossary in `CLAUDE.md` maps the Spanish domain words to their English names.
- **Consequences:**
  - The schema was renamed once early on (`productos` → `products`, …) in a dedicated migration.
  - UI strings are inline rather than in a translation layer. That keeps things simple because there is only one language; adding another would need extraction.

## 9. Business data only in the database

- **Context:** the repository is public, but the catalogue must print the owner's name, WhatsApp number and delivery points automatically.
- **Decision:**
  - Those values live only in the `settings` row, entered through a first-run screen and editable in Settings.
  - The code, migrations, tests, docs and screenshots use only example values.
  - Tests that need business data intercept Supabase with Playwright's `page.route` instead of touching the real row.
- **Consequences:**
  - A fresh deployment asks for its own details.
  - Nothing personal can leak through the source.
  - The app can't produce a catalogue until setup is complete.

## 10. End-to-end tests against the real database

- **Context:** the risky parts are the flows (saving, recovering, double taps, PDF), not isolated functions. There is a single Supabase project.
- **Decision:**
  - Playwright tests drive the real app with a dedicated test user.
  - Everything they create is prefixed `E2E` and deleted after each file, plus a global teardown as a safety net.
  - Tests never write to `settings`.
- **Consequences:**
  - High confidence in what the owner actually does.
  - The tests run locally rather than in CI, because they need the test user's credentials.
  - Each test run adds rows to the stock history. They are hidden once the test products are deleted.
