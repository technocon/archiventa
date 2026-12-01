# Deploying archiventa.com

The site runs as a **Cloudflare Worker with static assets**, built from this
GitHub repository by Workers Builds. There is no server code: `wrangler.jsonc`
tells Cloudflare to serve `dist/`, and `public/_headers` sets the security
headers.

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

## Secrets (for later Worker code)

When the `/api/intake` route is added, the CRM API key and the Turnstile secret
key go in **Settings → Variables and Secrets** as encrypted secrets. Never commit
them to the repository.

## Email

`hello@archiventa.com` is set up in **Email → Email Routing** on the
archiventa.com zone and forwards to the owner's inbox. If it moves to another
mail host, update the privacy notice (see README, Legal pages).
