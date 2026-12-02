# Deploying archiventa.com

The site runs as a **Cloudflare Worker with static assets**, built from this
GitHub repository by Workers Builds. `wrangler.jsonc` tells Cloudflare to serve
`dist/` (with `public/_headers` setting the security headers) and to run
`worker/index.ts` only for `/api/*`.

## Current setup

In **Workers & Pages → archiventa → Settings → Build**:

- Git repository: `technocon/archiventa`, production branch `main`
- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Non-production branch deploy command: `npx wrangler preview` (the default; needs the `previews` block in `wrangler.jsonc`)
- Build variable: `NODE_VERSION` = `22`
- API token: the dedicated "archiventa build token"

Every push to `main` deploys to production. Custom domain: `archiventa.com`
(DNS on Cloudflare).

## Branch previews

Turn on **Builds for non-production branches** in the same Build settings.
Each branch push then runs `npx wrangler preview`, which uploads a preview
without touching production, and Cloudflare posts a preview URL on the commit /
pull request. Keep `"previews": {}` in `wrangler.jsonc`, or branch builds fail. Check the preview, then merge
the pull request to deploy.

## Rolling back

**Workers & Pages → archiventa → Deployments** lists earlier versions. Pick one
and roll back; it takes effect in seconds. Then fix forward with a pull request.

## Intake API: switching it on

The Worker, the D1 database `archiventa-intake` and the 15-minute cron are
created by the deploy. Direct submission stays off until step 2 is done. Set
these in **Workers & Pages → archiventa → Settings → Variables and Secrets**,
type **Secret** (never commit them):

1. **Notification address.** Check that the address is a verified destination
   in **Email → Email Routing → Destination addresses** for archiventa.com.
2. `NOTIFY_TO`: that address. This switches direct submission on.
3. `TWENTY_URL` (e.g. `https://crm.example.com`) and `TWENTY_API_KEY` (Twenty:
   Settings → APIs & Webhooks → create key). Twenty must be reachable from the
   internet over HTTPS, for example through a Cloudflare Tunnel. Without these,
   submissions are stored and emailed, and sync once they are added.
4. Turnstile (recommended): **Turnstile → Add widget** for archiventa.com,
   managed mode. Set `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET`.

Check it: open https://archiventa.com/api/intake. It should show
`"enabled":true`.

Submissions are in **Storage & Databases → D1 → archiventa-intake → submissions**.
`sync_status` is `synced`, `retrying` (Twenty unreachable, will retry),
`failed` (gave up after about three days; `sync_error` says why) or
`not_configured` (Twenty secrets not set yet).

## Email

`hello@archiventa.com` is set up in **Email → Email Routing** on the
archiventa.com zone and forwards to the owner's inbox. If it moves to another
mail host, update the privacy notice (see README, Legal pages).
