This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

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
categories and media. The section heading applies to the whole homepage
directory. Each category keeps its original address when renamed, for example
[Ship Broking](http://localhost:3000/categories/ship-broking). The first three
services appear over the media. All service links open the category page
with the selected service in the filters and quote form. Switching media types
keeps the last saved image and video for that category.

In [Admin → Sellers](http://localhost:3000/admin/manageseller), choose the
category and select the services a company offers. Active sellers appear on
their category page. Select services to include the company in those filters.
Only the optional public business phone and email appear under **View Contact**.
Quote requests use the existing category-wide enquiry form and require the
PostgreSQL tables from `db/buy-leads.sql`.

The editor accepts JPEG, PNG, WebP, GIF, MP4 and WebM files up to 512 MB each.
There is no duration limit. Use a video codec supported by the intended browsers.

### Server configuration

- Set `MARINEMART_ADMIN_KEY` to a long random secret on the server. The owner
  signs in with username `admin` and this password. Keep the key private. It is
  also used to sign admin sessions and authorize category media changes.
  Without a key, only localhost origins in development can save. Keep a
  keyless development server bound to the loopback interface.
- Set `MARINEMART_SUBADMIN_PASSWORD` to configure the restricted sub-admin
  sign-in with username `subadmin`. Sub-admin access cannot manage staff,
  workspace settings, backups or category media.
- Run the app on one Node server with persistent writable storage. Set
  `MARINEMART_DATA_DIR` to the absolute path of that storage or use the default
  `.marinemart` directory in the project root. Back up `categories.json` and
  `media/` together. Files on temporary hosting storage disappear on redeploy.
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
refuses to replace an existing database workspace. Category media and DealHub
have separate storage requirements.

To run the import and persistence tests, set `ADMIN_TEST_DATABASE_URL` to a
local PostgreSQL database and run `npx tsx --test tests/admin-import.test.ts tests/admin-storage.test.ts tests/admin-blob.test.ts`.
The persistence test creates and removes its own schema.

### Admin sign-in

Git ignores `.env.local`, so a Git deployment does not include your local
admin password. All admin accounts require `MARINEMART_ADMIN_KEY` for sessions.

1. Open the Vercel project and go to **Settings → Environment Variables**.
2. Add `MARINEMART_ADMIN_KEY` as a secret for **Production**. Enter only the
   password value. Never prefix the name with `NEXT_PUBLIC_`.
3. In **Deployments**, redeploy the current production deployment. Open
   `/admin` on the production domain and sign in as `admin` with that password.

For a preview URL, configure a separate **Preview** secret and redeploy that
preview. See [Vercel's environment variable guide](https://vercel.com/docs/environment-variables/managing-environment-variables).

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
