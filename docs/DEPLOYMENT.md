# Deployment

Production is three free-tier services:

| Service | Role |
| --- | --- |
| **Vercel** | Builds the app and serves the static files |
| **Supabase** | Database, authentication and photo storage |
| **GitHub Actions** | A scheduled job that keeps the Supabase project awake |

## Vercel

### First-time setup

1. In Vercel, choose **Add New… → Project** and import the GitHub repository. For a private repository, grant access with **Adjust GitHub App Permissions**.
2. Vercel detects **Vite**. Keep the defaults: build command `npm run build`, output directory `dist`.
3. Under **Environment Variables**, add the two public Supabase values for *Production*, *Preview* and *Development*:

   | Name | Value |
   | --- | --- |
   | `VITE_SUPABASE_URL` | Project URL, from Supabase → Project Settings → API |
   | `VITE_SUPABASE_ANON_KEY` | The `anon` public key, from the same page |

   The `TEST_USER_*` variables are only for local end-to-end tests and must **not** be added to Vercel.
4. Click **Deploy**.

[`vercel.json`](../vercel.json) rewrites every path to `index.html`, so client-side routes such as `/catalog` work when the page is reloaded.

### Day to day

- **Production deploys automatically** on every push to `main`.
- **Preview deployments:** every push to another branch, and every pull request, gets its own preview URL. Previews use the same Supabase project, so they work on real data.
- **Changing a variable:** `VITE_` variables are baked into the bundle at build time. After changing one, redeploy with **Deployments → ⋯ → Redeploy**.
- **PWA updates:** the service worker uses `registerType: 'autoUpdate'`, so installed apps pick up a new deployment the next time they are opened while online.

## Supabase

### URL configuration

In **Authentication → URL Configuration**:

1. **Site URL:** the production URL, for example `https://<project>.vercel.app`.
2. **Redirect URLs:** add `https://<project>.vercel.app/**`, plus `http://localhost:5173/**` for local development. Add `https://*-<team>.vercel.app/**` if you want links from auth e-mails to work on preview deployments.

Auth e-mails (invitations, password resets) use these URLs, so they point to the app instead of `localhost`.

### Users

Public sign-up is **disabled** (**Authentication → Sign In / Providers → Allow new users to sign up** is off). To add a person:

1. **Authentication → Users → Add user → Create new user**, with their e-mail and a password (or **Send invitation**).
2. Set their display name, which the app uses in the greeting and the stock history. Either use the *Display name* field in the dashboard, or run in the SQL editor:

   ```sql
   update auth.users
   set raw_user_meta_data = coalesce(raw_user_meta_data, '{}') || '{"display_name": "Ana"}'
   where email = 'person@example.com';
   ```

Every signed-in user has the same permissions (see [DATABASE.md](DATABASE.md#security-model)).

The end-to-end tests use a separate, permanent test user whose credentials live only in `.env.local`.

### Migrations

Schema changes are SQL files in [`supabase/migrations/`](../supabase/migrations). See [DATABASE.md](DATABASE.md#creating-a-migration).

### Business details

The `settings` row (owner name, WhatsApp, Facebook, delivery points, catalogue message) is filled in from the app: on the first sign-in, the "Datos de tu negocio" screen asks for anything missing, and everything can be changed later in **Ajustes**. Nothing here needs configuring in Supabase by hand.

## Keep-alive workflow

Free Supabase projects are paused after about a week without activity. [`.github/workflows/keep-supabase-awake.yml`](../.github/workflows/keep-supabase-awake.yml) prevents that:

- It runs at 12:17 UTC every 3 days, and on demand from the **Actions** tab (**Run workflow**).
- It sends `POST /rest/v1/rpc/keep_alive` with the public `anon` key. `keep_alive()` only runs `select 1`: it reaches the database without reading any table, and it is the only thing `anon` is allowed to call.
- It fails (red) unless the response is HTTP 200, so a broken key or a paused project shows up in GitHub.

### Secrets

In the GitHub repository: **Settings → Secrets and variables → Actions → New repository secret**.

| Secret | Value |
| --- | --- |
| `SUPABASE_URL` | Same as `VITE_SUPABASE_URL` |
| `SUPABASE_ANON_KEY` | Same as `VITE_SUPABASE_ANON_KEY` |

Then run the workflow once by hand to check that it ends with `HTTP 200`.

### Troubleshooting

| Symptom | Cause |
| --- | --- |
| `HTTP 401` with `Invalid API key` | The `SUPABASE_ANON_KEY` secret is wrong or from another project |
| `HTTP 401` with `permission denied` | The workflow is calling a table instead of `keep_alive`, or `anon` lost `execute` on the function |
| `HTTP 404` | The `keep_alive` migration isn't applied, or `SUPABASE_URL` is wrong |
| `Missing SUPABASE_URL or SUPABASE_ANON_KEY secret` | A secret isn't defined in the repository |

## End-to-end tests

The Playwright tests run locally, not in CI: they need the test user's credentials and they write (and then delete) products in the real database. Run `npm run test:e2e` before pushing changes to the main flows.
