# Archiventa website (working build)

Single-page landing site for the AI archive brokerage. React + TypeScript +
Vite, with gsap for animation. No backend, no tracking, no external fonts.

## Run it

    npm install
    npm run dev       # local dev server
    npm run build     # static site in dist/ (open dist/index.html via any static host)

## Change the brand name

Everything that names the company is in `src/brand.ts`. Change `BRAND_NAME`
and rebuild: the tab title, logo mark (first letter), header, footer
wordmark and disclaimer all follow. Copy for every section is in the same file.

## Turn on the enquiry form

The hero form drafts an enquiry and shows what happens next. It sends
nothing until `CONTACT_EMAIL` in `src/brand.ts` is set; then "Send by email"
opens the visitor's mail app with the enquiry filled in. There are no file
uploads by design (metadata only).

## Before going live

- Remove `<meta name="robots" content="noindex">` from `index.html`.
- Deploy: `npm run build`, then upload `dist/` to Cloudflare Pages (see DEPLOY-CLOUDFLARE.md).
- Set `CONTACT_EMAIL`, and add privacy notice / imprint pages (needed for
  German and Dutch visitors).
- Keep `THIRD_PARTY_NOTICES.md` (MIT credit to Kedhareswer Naidu).

## Legal pages

`/privacy/`, `/terms/` and `/imprint/` are static pages generated from
`legal/build-legal.py` into `public/`. Edit the texts there, then run
`python3 legal/build-legal.py` and commit the regenerated files. Anything in
`[[double brackets]]` is a placeholder and shows highlighted on the page: fill
all of them (company, address, register, supervisory authority, governing law)
before removing `noindex`. These are drafts, not legal advice; have them
checked once the company and its jurisdiction are settled.

## Intake questionnaire

`/intake/` (static files in `public/intake/`) is a step-by-step questionnaire
for archive holders, advisers and AI buyers (`?role=holder|adviser|buyer`).
It collects metadata only and accepts no files. The header and "Who we serve"
buttons link to it via `intakeHref` in `src/brand.ts`.

While `ENDPOINT` in `public/intake/intake.js` is empty, answers go out as an
email the visitor sends to `hello@archiventa.com`. To connect a CRM (planned:
Twenty), add a Worker route such as `/api/intake` that accepts the JSON
payload described at the top of `intake.js`, protect it with Cloudflare
Turnstile, set `ENDPOINT`, and update section 3 of the privacy notice.
