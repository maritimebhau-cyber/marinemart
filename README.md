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

## Homepage category editor

Open [Admin → Maritime Categories](http://localhost:3000/admin/maritime-categories).
Choose a category and edit the heading, name, services or media. Saving the
section heading affects the whole section. The first three services appear
on the media and the rest appear as links. Switching media types keeps the
last saved image and video for that category.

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
