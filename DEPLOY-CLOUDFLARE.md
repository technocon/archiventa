# Deploy Archiventa to Cloudflare Pages

The upload file is `archiventa-pages-upload.zip`. It holds the built site, with security headers in `_headers` and the favicon.

## Option A: Deploy from GitHub as a Worker (what the Cloudflare dashboard offers now)

Use **Workers & Pages → Create → Import a repository** and pick `technocon/archiventa`. The settings are:
- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`. This reads `wrangler.jsonc`, which uploads `dist/` as static assets.
- Preview command: leave the default (`npx wrangler preview`)
- Variable: `NODE_VERSION` = `22`

Every push to `main` then deploys automatically. `_headers` applies the same way it does on Pages.

## Option A2: Deploy from GitHub with Pages

1. Go to **Workers & Pages → Create → Pages → Connect to Git**, then choose this repository.
2. Set **Framework preset** to `None`, **Build command** to `npm run build`, and **Build output directory** to `dist`.
3. Under **Environment variables**, add `NODE_VERSION` = `22`.
4. Click **Save and Deploy**. From then on, every push to `main` deploys the site, and every other branch gets its own preview address.

Note: a Pages project created by direct upload can't be switched to Git later. Choose one method from the start.

## Option B: Direct upload

### 1. Create the Pages project (one time, about 5 minutes)

1. In the Cloudflare dashboard, go to **Workers & Pages → Create → Pages → Upload assets**.
2. Name the project `archiventa`. You'll get a free test address, archiventa.pages.dev.
3. Drag in `archiventa-pages-upload.zip`, or the unzipped folder, and click **Deploy site**.
4. Open the archiventa.pages.dev link and check the site.

### 2. Connect the domain

1. In the Pages project, go to **Custom domains → Set up a custom domain**, enter `archiventa.com` and confirm. Because the domain is already on Cloudflare, it adds the DNS record for you.
2. Repeat for `www.archiventa.com`. Then, under the domain's **Rules → Redirect Rules**, add a rule that sends `www.archiventa.com/*` to `https://archiventa.com/${1}` with a 301.
3. HTTPS certificates are issued automatically, usually within minutes.

## Set up the contact email (free)

1. On the archiventa.com domain, go to **Email → Email Routing → Get started**.
2. Create `hello@archiventa.com`, or another address you prefer, and forward it to your own inbox. Cloudflare sends a confirmation email to that inbox first.
3. Tell Claude the address. It goes into `CONTACT_EMAIL` in `src/brand.ts`, and the enquiry form then works after a rebuild.

## Still deliberately switched off

- **Search indexing.** `index.html` carries `noindex`, so Google won't list the site yet. Remove it once the imprint (Impressum) and privacy notice pages exist.
- **Enquiry form.** It sends nothing until the contact email is set.

## Updating later

With GitHub, edit `src/brand.ts` and push. With direct upload, run `npm run build` and upload the new `dist/` folder under **Create deployment**. Either way, earlier deployments stay available, so you can roll back with one click.
