# Archiventa website

Landing site for Archiventa, a brokerage connecting authorised holders of
historical business archives with AI developers. Live at
https://archiventa.com.

React + TypeScript + Vite, with gsap for animation and Cinzel self-hosted
via `@fontsource/cinzel`. No tracking and no external fonts. The only server
code is a small Worker for `/api/intake` (see below).

## How changes go live

- `main` is production. **Every push to `main` deploys to archiventa.com**
  through Cloudflare Workers Builds (see `DEPLOY-CLOUDFLARE.md`).
- **Never push to `main` directly.** Work on a branch, open a pull request,
  check the branch preview, then merge.
- With non-production branch builds turned on in Cloudflare, each branch gets
  its own preview URL. Check it before merging.

## Run it locally

Node 22 (see `.nvmrc`).

    npm install
    npm run dev       # local dev server
    npm run build     # type-check, then build the static site into dist/

`npm run build:single` makes a one-file build in `dist-single/` for sharing a
preview outside Cloudflare.

## Where things live

| What | Where |
| --- | --- |
| Brand name, logos, contact email, accent, all page copy | `src/brand.ts` |
| Logo SVGs (white): horizontal, stacked, wordmark, quill-A mark | `src/assets/` |
| Page layout and animation | `src/components/ui/mosaic-site.tsx` |
| Security headers (CSP etc.) | `public/_headers` |
| Legal pages (generated) | `public/privacy/`, `public/terms/`, `public/imprint/` |
| Legal page source texts | `legal/build-legal.py` |
| Intake questionnaire | `public/intake/` |
| Intake API (Worker), lead scoring, D1 schema | `worker/` |
| Cloudflare Worker config | `wrangler.jsonc` |

The header uses `archiventa-horizontal-cinzel-white.svg` and the footer icon is
`archiventa-mark-white.svg`, both set in `src/brand.ts`.

## Enquiry form

The hero form drafts an enquiry. "Send by email" opens the visitor's mail app
addressed to `CONTACT_EMAIL` (`hello@archiventa.com`, routed by Cloudflare
Email Routing). There are no file uploads by design: metadata only.

## Intake questionnaire

`/intake/` is a step-by-step questionnaire for archive holders, advisers and AI
buyers (`?role=holder|adviser|buyer`). It collects metadata only and accepts no
files ("describe, don't send"). The header and "Who we serve" buttons link to
it via `intakeHref` in `src/brand.ts`.

Pressing Continue in the home page prompt box opens `/intake/` for the chosen
role and carries the typed text over as `#prefill=...` in the URL fragment (never
sent to a server). `intake.js` reads it once, clears it from the address bar, and
fills the main description field (`description` for holders and advisers,
`domains` for buyers).

### Direct submission and Twenty CRM

`worker/index.ts` handles `/api/intake`; everything else is served straight
from `dist/`. On submit it:

1. stores the answers in the D1 database `archiventa-intake` (Western Europe),
   with a 100-point score for archive holders (`worker/score.ts`, the rubric
   from section 11 of the business plan);
2. emails a notification with the answers and score to `NOTIFY_TO`;
3. pushes the lead to Twenty (a Person plus a Note). If Twenty is unreachable
   the row stays queued, and a cron trigger retries it every 15 minutes for
   about three days. Nothing is lost while the CRM is offline.

The form asks `GET /api/intake` whether direct submission is on. It is on only
once the `NOTIFY_TO` secret is set; until then, and whenever a submission
fails, the form falls back to "Send by email". Setup steps and secrets are in
`DEPLOY-CLOUDFLARE.md`.

To see submissions: Cloudflare dashboard, Storage & Databases, D1,
`archiventa-intake`, table `submissions` (`sync_status` shows which reached
Twenty).

Local testing: put test values in `.dev.vars` (git-ignored), run
`npx wrangler d1 execute archiventa-intake --local --file worker/schema.sql`
once, then `npm run build && npx wrangler dev --test-scheduled`.

## Legal pages

`/privacy/`, `/terms/` and `/imprint/` are static pages generated from
`legal/build-legal.py` into `public/`. Edit the texts there, run
`python3 legal/build-legal.py`, and commit the regenerated files. Anything in
`[[double brackets]]` is a placeholder and shows highlighted on the page.
These are drafts, not legal advice; have them checked once the company and its
jurisdiction are settled. If mail moves off Cloudflare Email Routing, update
the mailbox provider named in the privacy notice.

## Before the site is indexed

Search engines are blocked on purpose (`<meta name="robots" content="noindex">`
in `index.html`) until:

- every `[[placeholder]]` in the legal pages is filled (company name, address,
  register number, supervisory authority, governing law), and
- the legal pages have had a lawyer's review.

Then remove the `noindex` line in a pull request.

## Licence notice

Keep `THIRD_PARTY_NOTICES.md` (MIT credit to Kedhareswer Naidu for the Mosaic
template). It is also copied into `public/` so it ships with the site.
