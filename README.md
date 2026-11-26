# La Jut'u — Inventory

An installable web app (PWA) that runs the stock of **La Jut'u — Alimentos Naturales**, a small family business in La Paz, Bolivia, that makes jams, dried fruit, fruit leather, fruit pulp and honey by hand.

## The problem

The owner kept stock in her head and on paper, and answered every "what do you have?" on WhatsApp by typing a price list from memory. Stock went out of date, prices were inconsistent, and building a nice-looking catalogue meant hours in a design app.

This app gives her:

- **One tap per sale.** Big + / − buttons per size, synced instantly.
- **A catalogue in two taps.** A branded, phone-sized PDF built from what is in stock right now, sent straight to WhatsApp.
- **No jargon.** Everything in Bolivian Spanish, large type, plain-language errors that say what to do, designed for someone who is not comfortable with technology.

<p>
  <img src="docs/img/user-2-inventory.png" alt="Inventory with + and − buttons" width="200">
  <img src="docs/img/user-3-new-product.png" alt="New product form" width="200">
  <img src="docs/img/user-4-catalog.png" alt="Catalogue PDF preview" width="200">
  <img src="docs/img/user-5-menu.png" alt="Menu with WhatsApp link and settings" width="200">
</p>

## Features

- **Inventory:** products grouped by category, each with one or more sizes (quantity + unit + price in Bs + stock). Optimistic + / − backed by an atomic database function and an automatic stock history.
- **Product form:** a step-by-step form with category, name, sweetener, label colour, photo (compressed in the browser), sizes and a note. Validation before saving, double-tap protection, and recovery of products that were deleted earlier.
- **Catalogue PDF:** generated in the browser with `@react-pdf/renderer` (405×720 pt, 9:16): a cover, one section per category with vector package illustrations, a WhatsApp QR code and the delivery points. Category picker, live preview, Web Share API on phones, download elsewhere.
- **Settings:** business details, delivery points, quick sizes per category, a trash with restore / empty, and a stock history showing who changed what.
- **First-run setup:** until the business details exist, the app asks for them once ("Datos de tu negocio"). No business data lives in the code.
- **PWA:** installable, app shell cached for offline use, a friendly offline screen.

## Tech stack

| Layer | Choice |
| --- | --- |
| UI | React 19, TypeScript (strict), Vite, React Router |
| Styling | Tailwind CSS v4 with design tokens from [design/DESIGN.md](design/DESIGN.md) |
| Data | Supabase: Postgres with RLS, Auth (email + password), Storage for photos |
| Client state | TanStack Query, React Hook Form + Zod |
| PDF | `@react-pdf/renderer`, `qrcode`, `pdfjs-dist` for the preview |
| PWA | `vite-plugin-pwa` (Workbox) |
| Quality | Playwright end-to-end tests, oxlint |
| Hosting | Vercel; a GitHub Actions job keeps the free Supabase project awake |

## Documentation

- [Architecture](docs/ARCHITECTURE.md): how the pieces fit, with diagrams.
- [Database](docs/DATABASE.md): schema, functions, triggers and the security model.
- [Deployment](docs/DEPLOYMENT.md): Vercel, Supabase configuration and the keep-alive workflow.
- [Design decisions](docs/DECISIONS.md): the important choices and their trade-offs.
- [Design system](design/DESIGN.md): colours, type, components and accessibility rules.
- [User guide (Spanish)](docs/user-guide-es.md): a printable guide for the owner.

## Running locally

Requires Node 22+ and a Supabase project with the migrations in `supabase/migrations/` applied.

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:5173
```

On first login the app asks for the business details and stores them in the `settings` table.

### Environment variables

| Variable | Used for |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL (Project Settings → API) |
| `VITE_SUPABASE_ANON_KEY` | Supabase public `anon` key |
| `TEST_USER_EMAIL` | Test user, `npm run test:e2e` only |
| `TEST_USER_PASSWORD` | Test user, `npm run test:e2e` only |

`.env.local` is git-ignored. Only the two `VITE_` variables go to Vercel.

### npm scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build (to try the PWA and offline mode) |
| `npm run lint` | oxlint |
| `npm run test:e2e` | Playwright end-to-end tests |
| `npm run mascot` | Regenerate the mascot icons in `public/brand/` from the logo artwork |

## Tests

`npm run test:e2e` runs Playwright against the dev server with the locally installed Chrome. It covers:

- login (wrong and right password)
- stock changes with + and −, checked on screen and in the database
- creating a product with two sizes, then editing it
- a double tap on Save creating the product only once
- deleting a product and recovering it
- first-run setup, with the Supabase responses mocked
- generating the catalogue PDF

The tests run against a real Supabase project as a dedicated test user. Every product they create starts with `E2E` and is deleted afterwards, also from a global teardown. They never write to the `settings` row: tests that need business data intercept Supabase with `page.route`.

## Deployment

Every push to `main` deploys to Vercel. [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) covers the full setup, including the Supabase URL configuration and the keep-alive secrets.

## Project structure

```text
.
├── .github/workflows/      keep-supabase-awake.yml (keep-alive ping every 3 days)
├── design/
│   ├── DESIGN.md           design system
│   └── artwork/            logo used to generate the mascot icons
├── docs/                   documentation and screenshots
├── public/
│   ├── brand/              mascot icons (generated by `npm run mascot`)
│   └── fonts/              TTF fonts embedded in the PDF
├── scripts/mascot.mjs      crops the logo into round and maskable icons
├── src/
│   ├── components/         Package (SVG illustrations), ProductCard, BusinessForm, Header, Toaster
│   ├── lib/                Supabase client, auth, data hooks, brand constants, generated DB types
│   ├── pages/              one file per screen: Inventory, ProductForm, Catalog, Settings, Setup, Login, StyleGuide
│   └── pdf/                catalogue document, SVG → react-pdf converter, rendering and preview
├── supabase/migrations/    SQL migrations (schema, RLS, functions)
└── tests/                  Playwright end-to-end tests
```

## Conventions

- Code, comments, file names, commits and the database are in English; everything the user sees is in Bolivian Spanish.
- The repository holds no real business or personal data: those live only in the database and are entered through the app.
