# Architecture

La Jut'u Inventory is a single-page React app with no server code of its own. The browser talks directly to Supabase, and Postgres row-level security decides what each request may do.

## System overview

```mermaid
flowchart LR
  subgraph Phone["Owner's phone or computer"]
    PWA["PWA (React app)"]
    SW["Service worker<br/>app shell cache"]
    PWA --- SW
  end

  subgraph Vercel
    Static["Static build<br/>index.html, JS, CSS, icons"]
  end

  subgraph Supabase
    Auth["Auth<br/>email + password"]
    REST["PostgREST API"]
    DB[("Postgres<br/>RLS on every table")]
    Storage["Storage<br/>product photos"]
    REST --> DB
  end

  subgraph GitHub
    Action["Actions: keep-supabase-awake<br/>every 3 days"]
  end

  PWA -- "HTTPS: app files (first load and updates)" --> Static
  PWA -- "sign in, session refresh" --> Auth
  PWA -- "queries and RPCs with the user's JWT" --> REST
  PWA -- "upload and signed URLs" --> Storage
  Action -- "POST /rpc/keep_alive (anon key)" --> REST
```

- **Vercel** serves only static files. `vercel.json` rewrites every path to `index.html` so client-side routes such as `/catalog` work on reload.
- **The service worker** (Workbox, via `vite-plugin-pwa`) precaches the app shell: HTML, JS, CSS and the mascot icon. Data is never cached: without a connection the app shows an offline screen instead of possibly stale stock.
- **Supabase** provides authentication, the database (through the auto-generated PostgREST API) and file storage. Every call carries the signed-in user's JWT, and RLS policies grant access only to the `authenticated` role.
- **GitHub Actions** calls a harmless `keep_alive()` function every 3 days so the free Supabase project is not paused for inactivity.

## Front-end modules

```mermaid
flowchart TB
  App["App.tsx<br/>routes, session and setup guards, offline screen"]

  subgraph Pages["src/pages (one file per screen)"]
    Login
    Setup["Setup<br/>Datos de tu negocio"]
    Inventory
    ProductForm["ProductForm<br/>lazy-loaded"]
    Catalog["Catalog<br/>lazy-loaded"]
    Settings["Settings<br/>lazy-loaded"]
  end

  subgraph Components["src/components"]
    Header
    ProductCard
    Package["Package<br/>SVG illustrations"]
    BusinessForm
    Toaster
  end

  subgraph Lib["src/lib"]
    auth["auth.tsx<br/>session context"]
    inventory["inventory.ts<br/>TanStack Query hooks"]
    brand["brand.ts<br/>categories, fruits, sweeteners"]
    supabase["supabase.ts<br/>client"]
    types["database.types.ts<br/>generated"]
  end

  subgraph PDF["src/pdf (loaded only by Catalog)"]
    Doc["CatalogDocument.tsx"]
    svg["svg.tsx<br/>SVG to react-pdf"]
    render["render.tsx<br/>fonts, blob, preview images"]
  end

  App --> Pages
  Inventory --> Header & ProductCard
  ProductCard --> Package
  Setup & Settings --> BusinessForm
  Catalog --> render --> Doc --> svg --> Package
  Pages --> inventory --> supabase
  Login --> auth --> supabase
  inventory --> types
```

| Module | Responsibility |
| --- | --- |
| **Auth** (`lib/auth.tsx`, `pages/Login.tsx`) | Email and password sign-in with Supabase Auth. A session context drives the `RequireSession` guard; sign-in errors are turned into plain Spanish. |
| **Setup guard** (`App.tsx`, `pages/Setup.tsx`) | After sign-in, if the business details in `settings` are incomplete, every route redirects to `/setup` once. |
| **Inventory** (`pages/Inventory.tsx`, `components/ProductCard.tsx`) | Lists active products by category, with search and tabs. + / − are optimistic updates through the `change_stock` RPC; on failure only that tap is reverted. |
| **Product form** (`pages/ProductForm.tsx`) | Create and edit products and their sizes with React Hook Form + Zod. Before inserting it looks for a "twin" (same category, name and sweetener): an active one is an error, a deleted one is offered back. Photos are resized to WebP in the browser before upload. |
| **Catalogue PDF** (`pages/Catalog.tsx`, `pdf/*`) | Filters to sizes with stock, renders the document with `@react-pdf/renderer`, renders each page to an image with `pdfjs-dist` for a preview that looks the same on every phone, then shares (Web Share API) or downloads it. |
| **Settings** (`pages/Settings.tsx`, `components/BusinessForm.tsx`) | Business details, quick sizes per category, trash (restore or delete for good) and the paginated stock history from the `stock_history` RPC. |
| **Package illustrations** (`components/Package.tsx`) | One SVG per category (jar, honey jar, pouch, rolls, cup), coloured per product. The PDF reuses the same component through `pdf/svg.tsx`, which maps browser SVG elements to react-pdf primitives so the drawings stay vector. |

### Data flow

- All server state goes through TanStack Query hooks in `lib/inventory.ts`; components never call Supabase directly.
- Mutations invalidate the queries they affect. Stock changes refetch only after the last pending tap, so the numbers don't jump while someone taps quickly.
- Business details (owner name, WhatsApp, Facebook, delivery points, message) are read from `settings` at runtime. The code holds no real values, not even as fallbacks.

### Bundle splitting

The inventory screen is what opens most often, so it ships in the main bundle. The product form, catalogue, settings and setup screens are `React.lazy` routes. The PDF toolchain (react-pdf, pdf.js, the QR encoder) is about 1.9 MB, lives in its own chunk, loads only when the catalogue opens, and is left out of the service worker precache.

## Why each technology

| Technology | Why |
| --- | --- |
| **React + TypeScript + Vite** | A familiar, well-supported stack with fast builds. Strict TypeScript and generated database types catch schema drift at compile time. |
| **Tailwind CSS v4** | Design tokens from `DESIGN.md` live in `@theme`, so every colour and size in the UI comes from one source. |
| **Supabase** | Postgres, auth and storage with no server to run or pay for. RLS keeps the security rules in the database, next to the data. |
| **TanStack Query** | Caching, optimistic updates and invalidation for a UI that must feel instant on a slow mobile connection. |
| **React Hook Form + Zod** | Validation with field-level Spanish messages, without re-rendering the whole form on each keystroke. |
| **@react-pdf/renderer** | Builds the PDF in the browser from React components, so the catalogue reuses the app's components and tokens and needs no server. |
| **pdfjs-dist** | Turns the generated PDF into page images for a preview that behaves the same on iOS and Android (an embedded PDF viewer often shows only the first page on phones). |
| **vite-plugin-pwa** | Makes the app installable from the browser with no app store, and keeps the shell available offline. |
| **Vercel** | Zero-config static hosting with a preview URL for every push. |
| **Playwright** | End-to-end tests of the real flows in a real browser, including PDF download and network mocking. |
