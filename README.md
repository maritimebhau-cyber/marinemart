This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Publishing marine-mart.com

The Hostinger PHP/HTML site deploys this repository from `main`.
`.htaccess` serves the checked-in images and video. `index.php` forwards
page, Next.js and API requests to the production app at
`https://marinemart.vercel.app`. It requires PHP 8 with cURL, HTTPS and
rewrite support. Keep the upstream URL on the Vercel project hostname to
avoid sending requests back to Hostinger in a loop. The Next.js deployment
owns the application data, sessions and server secrets.

After deploying, check that the homepage video plays and that selecting a
category from the search results opens its page. Check sign-in and file
uploads with a test account before relying on them. Hostinger and Vercel
both apply request limits while traffic passes through both services.

To serve the app directly from Vercel, use the project's recommended DNS
records for the root domain and `www` in Hostinger. Preserve email and
unrelated DNS records. Verify HTTPS and both hostnames after the change.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Buyer and seller accounts

Open [Sign up](http://localhost:3000/join) or [Sign in](http://localhost:3000/?signin=login).
New members verify an email link in the same browser, confirm a six-digit SMS
code and choose a password. Either contact and the password then work for sign-in.
**Forgot password?** verifies one registered contact and invalidates previous
marketplace sessions. Older single-contact accounts keep their original login.
The new session cookie requires existing members to sign in once after upgrading.
Staff and separate Buy Leads credentials are unchanged.

Firebase provides contact verification. MarineMart stores password hashes and
hashed contact lookups in private Blob or the local data directory. Use a strong
`MARINEMART_SESSION_KEY` or the existing `MARINEMART_ADMIN_KEY` on the server.
Keep development, preview and production storage and signing keys separate.

### Firebase setup for real messages

1. In Firebase Authentication, enable **Email/Password**, **Email link
   (passwordless sign-in)** and **Phone**. Add each site hostname, including
   `marine-mart.com`, `www.marine-mart.com` and `marinemart.vercel.app`, to
   Authorized domains. Keep the default Firebase email action handler.
2. Set `FIREBASE_PROJECT_ID` and `FIREBASE_API_KEY` from the Firebase web app
   configuration. The browser uses this web API key for phone verification.
   Never use a service account key here. The key must allow Firebase Auth
   requests from both the browser and the server.
3. Limit the Firebase SMS region policy to your markets, review quotas and
   billing, and set `FIREBASE_SMS_MODE=live` only when ready to send real SMS.
   Add these settings to Vercel and redeploy, or to `.env.local` and restart.
   The app does not enable billing or enforce a daily spending cap.
   [Firebase limits](https://firebase.google.com/docs/auth/limits) require
   Blaze for real SMS and limit Spark to five email sign-in links per day.
   [Google Identity Platform pricing](https://cloud.google.com/identity-platform/pricing)
   lists the first ten SMS per day as unbilled. Additional messages can cost money.

### Test without sending messages

Use the [Firebase Auth emulator](https://firebase.google.com/docs/emulator-suite/connect_auth)
with a separate local data directory. Run this in one terminal.

```sh
npx firebase-tools emulators:start --only auth --project demo-marinemart --config firebase.emulators.json
```

For the Next.js development server, set `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9198`
and `MARINEMART_DATA_DIR=.marinemart/auth-demo` locally. Use a local signing key,
unset private Blob credentials and run `npm run dev`. Use the link and code printed
in the emulator terminal. The emulator is ignored on Vercel and in production.
For Firebase console test numbers, use a separate development project and set
`FIREBASE_TEST_PHONE` to the exact fictional number including country code.
Leave live mode off. Never configure fictional numbers on a production project.

Run `npx tsx --test tests/marketplace-auth.test.ts` for isolated API tests.

## DealHub negotiations

Open the [buyer dashboard](http://localhost:3000/component/buyers) and select
**DealHub Negotiations**. **Create New** and **Get Quote** save requests in
`dealhub/` under `MARINEMART_DATA_DIR` (default `.marinemart`). Use a single
Node server with persistent writable storage. Guest buyers need their original
browser cookie to reopen their negotiations.

The buyer dashboard checks for updates on focus and every 15 seconds while
visible. An open negotiation with an `offer` appears under **Inbound Offers**.
The buyer API accepts quote requests, messages and offer acceptance. Supplier
submission and delivery are separate integrations that are not connected yet.

## Seller port directory

The [seller onboarding form](http://localhost:3000/sellerdashboard/gstverifyform)
uses a local copy of [UNECE UN/LOCODE 2025-1](https://unlocode.unece.org/publications/)
for both port fields. The directory comes from the
[CSV conversion](https://github.com/datasets/un-locode/tree/2025-1) and includes
maritime and inland water locations (functions 1 and 8). The generator excludes
codes marked for removal and groups alternate names under one code.

To update the directory, change the release tag in `scripts/generate-ports.mjs`,
run `node scripts/generate-ports.mjs` and commit the regenerated `ports.json`.
The form needs no external API to search the directory.

## Maritime categories and services

Open [Admin → Maritime Categories](http://localhost:3000/admin/maritime-categories).
Choose a category to edit its name, page description, services, related
categories and media. The homepage shows the searchable directory, its
section heading, cards and service links. Category pages show only the public
sellers assigned to that category. An empty category still accepts quotes.
Choosing a different category opens its page. **All categories** shows the
full public directory only when selected.
Products remain in the buyer catalog. The quote form opens from
**Request a quote** or **Get Best Price**.
Each category keeps its original address when renamed, for example
[Ship Broking](http://localhost:3000/categories/ship-broking). The first three
services appear over the media. All service links open the category page
with the selected service in the filters and quote form. Switching media types
keeps the last saved image and video for that category.
After a successful save the editor opens [Maritime Categories & Services](http://localhost:3000/#maritime-categories).
Failed saves leave the draft open.

In [Admin → Sellers](http://localhost:3000/admin/manageseller), filter by
category and service. **View category** opens the same selection on the public
site. Its count includes all public matches, independent of admin search and
status filters. Use **No matching category** to find sellers needing a category.

Active and pending sellers with a company name and a matching category appear
automatically, including spreadsheet imports. For pending sellers, only the
company name, business type, country and services appear publicly. Use
**Edit listing** to change the category, select services or enter additional
services one per line. Uncheck **Show on category page** to keep a listing hidden.
**List publicly** and **Hide public listing** change visibility without
activating the account. Blocking or deleting a company removes its listing.
Leave services blank to list only in the main category. Service filters match
companies offering at least one selected service. When there are no matches,
the quote form keeps the requested service.
[Shipbuilding](http://localhost:3000/categories/shipbuilding) and
[Shipbuilding & Ship Yard](http://localhost:3000/categories/shipbuilding-ship-yard)
show the same sellers. Open category pages refresh after local admin saves,
on focus and every 30 seconds while visible.
For active sellers, only the optional public business phone and email appear under **View Contact**.
Quote requests use the existing category-wide enquiry form and require the
PostgreSQL tables from `db/buy-leads.sql` when PostgreSQL is configured. If
PostgreSQL is not configured but private Vercel Blob is available, Buy Leads
stores enquiries, seller profiles, sessions and saved leads in the private
`buy-leads/records.json` document.

The editor accepts JPEG, PNG, WebP, GIF, MP4 and WebM files up to 512 MB each.
There is no duration limit. Use a video codec supported by the intended browsers.

### Server configuration

- Set `MARINEMART_ADMIN_KEY` to a private random secret for signing sessions
  and authorizing category media changes. Keep it separate from the
  [account passwords](#admin-sign-in). Changing this key signs everyone out.
- With local file storage and no configured key or passwords, localhost
  development allows owner access without signing in. Keep such a server
  bound to the loopback interface.
- On Vercel, connect the same private Blob store as the admin workspace
  and set `BLOB_READ_WRITE_TOKEN` on the server. Edits use
  `maritime/categories.json` and `maritime/media/`. For files over 4 MiB,
  the editor requests a short-lived upload token. The server checks the
  staged file type before publishing it. Unused staging uploads expire
  after a day. PostgreSQL alone does not provide category storage on Vercel.
- Without Blob, a self-hosted Node server uses `MARINEMART_DATA_DIR`
  (default `.marinemart`). Back up `categories.json` and `media/` together.
  Switching to Blob does not migrate local files.
- For deployment, use HTTPS and allow the upload size and timeout you need
  at the reverse proxy. Preserve the public Host header for same-origin saves.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

### Saving admin CSV imports

The import dialog accepts up to 1,000 rows per file and a maximum file size
of 2 MB. The server saves the mapped records in private Vercel Blob or PostgreSQL. A failed validation
or a concurrent edit leaves the previous revision intact.

In **Admin → Buyers** and **Admin → Sellers**, use the first row for headings.
New headings become editable columns when the import succeeds. Under **Review
columns**, you can skip a column or map it to an existing field. Buyer and seller
columns are independent. A buyer sheet's ID column is saved as text alongside
the system-generated record ID. Seller IDs, seller status, passwords and
document uploads are excluded from automatic mapping. Use **Jump to column**
to find a field on wide tables. CSV exports and templates include custom columns.

If a concurrent save wins, buyer and seller imports retry against the latest
records. Retrying the same request from the same page revision uses the saved
result. A fresh upload on a newer revision creates new records.

1. For MarineMart on Vercel, connect a **private** Blob store to Production.
   The server uses the linked `BLOB_READ_WRITE_TOKEN` or `BLOB_STORE_ID`.
   Keep these server-side and use a separate store for any preview environment.
2. Redeploy, then open `/admin`. The first save creates `admin/workspace.json`.
   Attachments and backup snapshots also stay in the private store.
3. Import a CSV and reload the records page to verify the save. If an edit
   conflict occurs, reload before retrying.

Blob takes precedence when both storage providers are configured. Changing stores
does not move data. For PostgreSQL deployments without Blob, set `DATABASE_URL`
or `POSTGRES_URL`. The first read creates the admin tables. If the runtime role
cannot create tables, run `db/admin.sql` in one transaction with a migration role
and grant the runtime role read and write access to those tables.

Without hosted storage, local development can use `.marinemart/admin`. Vercel
requires persistent storage and will refuse to use local files for admin records.
To migrate a file workspace to PostgreSQL, pause edits and run `node scripts/migrate-admin.mjs`
with the destination database configured. It leaves local files intact and
refuses to replace an existing database workspace. DealHub uses separate storage.

To run the sign-in, import and persistence tests, set `ADMIN_TEST_DATABASE_URL` to a
local PostgreSQL database and run `npx tsx --test tests/admin-session.test.ts tests/admin-import.test.ts tests/admin-storage.test.ts tests/admin-blob.test.ts tests/maritime-categories.test.ts`.
The persistence test creates and removes its own schema.

### Admin sign-in

Set a separate `MARINEMART_ADMIN_KEY` and the account passwords below in
`.env.local` for development. Restart the server after editing the file.

| Account | Username | Password variable | Sign-in page |
| --- | --- | --- | --- |
| Super Admin (owner) | `superadmin` | `MARINEMART_SUPERADMIN_PASSWORD` | [Super Admin](http://localhost:3000/superadmin) |
| Admin | `admin` | `MARINEMART_ADMIN_PASSWORD` | [Admin](http://localhost:3000/admin) |
| Sub Admin | `subadmin` | `MARINEMART_SUBADMIN_PASSWORD` | [Sub Admin](http://localhost:3000/subadmin) |

Super Admin and Admin have full workspace access. Sub Admin can manage buyers,
sellers, products, orders and leads. Staff with individual accounts use
**Staff sign-in** on the admin page with their email and password. Changing
an account password invalidates its sessions. Removing a password disables
that username.

Git ignores `.env.local`. For Vercel, add the key and passwords as separate
**Production** secrets in **Settings → Environment Variables** and redeploy.
Never prefix these names with `NEXT_PUBLIC_`. When upgrading from the old
owner login, rotate the key previously used as a password and configure
the new password variables before deploying.

For a preview URL, configure a separate **Preview** secret and redeploy that
preview. See [Vercel's environment variable guide](https://vercel.com/docs/environment-variables/managing-environment-variables).

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
