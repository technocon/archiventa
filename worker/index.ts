// archiventa.com Worker. Static files are served from dist/ by the assets binding; this
// script only runs for /api/* (see run_worker_first in wrangler.jsonc).
//
// POST /api/intake  stores the questionnaire answers in D1 first, then (in the background)
//                   emails a notification and pushes the lead to Twenty CRM. If Twenty is
//                   unreachable, the row stays "pending" and the cron trigger retries it.
// GET  /api/intake  tells the form whether this route is switched on and which Turnstile
//                   site key to use. Until NOTIFY_TO is set, the form keeps using email.
//
// Secrets (Workers & Pages > archiventa > Settings > Variables and Secrets, type Secret):
//   NOTIFY_TO         address that gets a notification per submission (must be a verified
//                     destination in Email Routing). Setting it switches the route on.
//   TWENTY_URL        base URL of the Twenty instance, e.g. https://crm.example.com
//   TWENTY_API_KEY    Twenty API key (Settings > APIs & Webhooks in Twenty)
//   TURNSTILE_SECRET  Turnstile secret key; when set, every submission must pass Turnstile
//   TURNSTILE_SITE_KEY  Turnstile site key (public; may be a plain variable)

import { EmailMessage } from "cloudflare:email"
import { scoreHolder, BAND_LABEL, CRITERIA, type Answers, type Score } from "./score"

interface D1Result<T> { results: T[] }
interface D1Stmt { bind(...v: unknown[]): D1Stmt; run(): Promise<unknown>; all<T = Record<string, unknown>>(): Promise<D1Result<T>>; first<T = Record<string, unknown>>(): Promise<T | null> }
interface D1 { prepare(sql: string): D1Stmt }
interface Ctx { waitUntil(p: Promise<unknown>): void }

export interface Env {
  ASSETS: { fetch(r: Request): Promise<Response> }
  DB: D1
  MAILER?: { send(m: EmailMessage): Promise<void> }
  NOTIFY_TO?: string
  TWENTY_URL?: string
  TWENTY_API_KEY?: string
  TURNSTILE_SECRET?: string
  TURNSTILE_SITE_KEY?: string
}

type Row = {
  id: string; created_at: string; form: string; name: string; email: string; organisation: string; company: string
  answers: string; score: number | null; band: string | null; holds: string | null; breakdown: string | null
  sync_attempts: number; twenty_person_id: string | null; twenty_note_id: string | null
}

const FORMS: Record<string, string> = { holder: "Archive holder", adviser: "Adviser / referrer", buyer: "AI buyer" }
const FROM = "intake@archiventa.com"
const MAX_BODY = 64 * 1024
const MAX_PER_HOUR = 5
const MAX_SYNC_ATTEMPTS = 300 // every 15 minutes, about three days
const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[A-Za-z]{2,}$/

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" } })

export default {
  async fetch(req: Request, env: Env, ctx: Ctx): Promise<Response> {
    const url = new URL(req.url)
    if (url.pathname === "/api/intake" || url.pathname === "/api/intake/") {
      if (req.method === "GET") return json({ enabled: !!(env.NOTIFY_TO && env.MAILER), turnstileSiteKey: env.TURNSTILE_SITE_KEY || null })
      if (req.method === "POST") return handleSubmit(req, env, ctx)
      return json({ error: "method_not_allowed" }, 405)
    }
    if (url.pathname.startsWith("/api/")) return json({ error: "not_found" }, 404)
    return env.ASSETS.fetch(req)
  },

  async scheduled(_event: unknown, env: Env, ctx: Ctx): Promise<void> {
    if (!twentyConfigured(env)) return
    const { results } = await env.DB.prepare(
      "SELECT * FROM submissions WHERE sync_status IN ('pending','retrying','not_configured') AND sync_attempts < ? ORDER BY created_at LIMIT 20"
    ).bind(MAX_SYNC_ATTEMPTS).all<Row>()
    for (const row of results) {
      const ok = await syncToTwenty(env, row)
      if (!ok) break // Twenty is probably unreachable; don't hammer it with the rest of the queue
    }
  },
}

async function handleSubmit(req: Request, env: Env, ctx: Ctx): Promise<Response> {
  if (!(env.NOTIFY_TO && env.MAILER)) return json({ error: "not_enabled" }, 503)
  const origin = req.headers.get("origin")
  if (origin && new URL(origin).host !== new URL(req.url).host) return json({ error: "bad_origin" }, 403)
  const len = Number(req.headers.get("content-length") || 0)
  if (len > MAX_BODY) return json({ error: "too_large" }, 413)
  const text = await req.text()
  if (text.length > MAX_BODY) return json({ error: "too_large" }, 413)

  let body: { form?: unknown; version?: unknown; answers?: unknown; turnstileToken?: unknown; website?: unknown }
  try { body = JSON.parse(text) } catch { return json({ error: "bad_json" }, 400) }

  // Honeypot: a hidden field people never see. Pretend success so bots learn nothing.
  if (typeof body.website === "string" && body.website.trim()) return json({ ok: true }, 201)

  const form = typeof body.form === "string" && FORMS[body.form] ? body.form : null
  if (!form) return json({ error: "bad_form" }, 400)
  const answers = cleanAnswers(body.answers)
  if (!answers) return json({ error: "bad_answers" }, 400)
  const email = typeof answers.email === "string" ? answers.email.trim() : ""
  const name = typeof answers.name === "string" ? answers.name.trim() : ""
  if (!name || !EMAIL_RE.test(email)) return json({ error: "missing_contact" }, 400)
  if (!Array.isArray(answers.confirmMetadata) || answers.confirmMetadata.length < 2) return json({ error: "missing_confirmation" }, 400)

  const ip = req.headers.get("cf-connecting-ip") || ""
  if (env.TURNSTILE_SECRET) {
    const token = typeof body.turnstileToken === "string" ? body.turnstileToken : ""
    if (!token || !(await turnstileOk(env.TURNSTILE_SECRET, token, ip))) return json({ error: "turnstile_failed" }, 403)
  }

  const ipHash = await sha256(ip + "|" + new Date().toISOString().slice(0, 10))
  const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM submissions WHERE ip_hash = ? AND created_at > ?")
    .bind(ipHash, new Date(Date.now() - 3600_000).toISOString()).first<{ n: number }>()
  if ((recent?.n || 0) >= MAX_PER_HOUR) return json({ error: "rate_limited" }, 429)

  const score = form === "holder" ? scoreHolder(answers) : null
  const row: Row = {
    id: crypto.randomUUID(), created_at: new Date().toISOString(), form, name, email,
    organisation: str(answers.organisation), company: str(answers.company), answers: JSON.stringify(answers),
    score: score ? score.total : null, band: score ? score.band : null,
    holds: score ? JSON.stringify(score.holds) : null, breakdown: score ? JSON.stringify(score.breakdown) : null,
    sync_attempts: 0, twenty_person_id: null, twenty_note_id: null,
  }
  await env.DB.prepare(
    `INSERT INTO submissions (id, created_at, form, form_version, name, email, organisation, company, answers, score, band, holds, breakdown, sync_status, ip_hash)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(row.id, row.created_at, form, str(body.version), name, email, row.organisation, row.company, row.answers,
    row.score, row.band, row.holds, row.breakdown, twentyConfigured(env) ? "pending" : "not_configured", ipHash).run()

  // Saved: the visitor is done. Notification and CRM sync happen after the response.
  ctx.waitUntil(notify(env, row, answers, score))
  if (twentyConfigured(env)) ctx.waitUntil(syncToTwenty(env, row))
  return json({ ok: true, id: row.id }, 201)
}

function cleanAnswers(raw: unknown): Answers | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null
  const out: Answers = {}
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^[A-Za-z]{1,40}$/.test(k)) return null
    if (typeof v === "string") { if (v.length > 2000) return null; out[k] = v }
    else if (Array.isArray(v)) {
      if (v.length > 20 || v.some(x => typeof x !== "string" || x.length > 300)) return null
      out[k] = v as string[]
    } else return null
  }
  return Object.keys(out).length > 80 ? null : out
}

const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "")

async function sha256(s: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, "0")).join("")
}

async function turnstileOk(secret: string, token: string, ip: string): Promise<boolean> {
  const fd = new FormData()
  fd.append("secret", secret); fd.append("response", token)
  if (ip) fd.append("remoteip", ip)
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: fd })
    const j = (await r.json()) as { success?: boolean }
    return !!j.success
  } catch { return false }
}

/* ---------- the written summary used by both the email and the Twenty note ---------- */

function summary(row: Row, answers: Answers, score: Score | null): string {
  const lines = [`${FORMS[row.form]} intake, received ${row.created_at.slice(0, 16).replace("T", " ")} UTC`, ""]
  if (score) {
    lines.push(`Score: ${score.total}/100. ${BAND_LABEL[score.band]}`)
    if (score.holds.length) lines.push(`Holds: ${score.holds.join("; ")}`)
    lines.push(...CRITERIA.map(c => `- ${c.name}: ${score.breakdown[c.key]}/${c.max}`))
    lines.push("Authority is scored as claimed, not verified. Check it in the scorecard before relying on the total.", "")
  }
  for (const [k, v] of Object.entries(answers)) lines.push(`${k}: ${Array.isArray(v) ? v.join("; ") : v}`)
  lines.push("", `Submission id: ${row.id}`)
  return lines.join("\n")
}

/* ---------- notification email via Email Routing ---------- */

async function notify(env: Env, row: Row, answers: Answers, score: Score | null): Promise<void> {
  if (!env.MAILER || !env.NOTIFY_TO) return
  const subject = `Intake: ${FORMS[row.form]}${row.company || row.organisation ? " – " + (row.company || row.organisation) : ""}${score ? ` (${score.total}/100)` : ""}`
  const clean = (s: string) => s.replace(/[\r\n]+/g, " ")
  const b64 = (s: string) => {
    const bytes = new TextEncoder().encode(s)
    let bin = ""
    for (const b of bytes) bin += String.fromCharCode(b)
    return btoa(bin)
  }
  const mime = [
    `From: Archiventa intake <${FROM}>`,
    `To: ${clean(env.NOTIFY_TO)}`,
    `Reply-To: ${clean(row.email)}`,
    `Subject: =?UTF-8?B?${b64(clean(subject))}?=`,
    `Message-ID: <${row.id}@archiventa.com>`,
    `Date: ${new Date().toUTCString()}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: base64",
    "",
    b64(summary(row, answers, score)).replace(/.{76}/g, "$&\r\n"),
  ].join("\r\n")
  try {
    await env.MAILER.send(new EmailMessage(FROM, env.NOTIFY_TO, mime))
    await env.DB.prepare("UPDATE submissions SET notified_at = ? WHERE id = ?").bind(new Date().toISOString(), row.id).run()
  } catch (e) {
    console.error("notify failed", row.id, String(e))
  }
}

/* ---------- Twenty CRM ---------- */

const twentyConfigured = (env: Env) => !!(env.TWENTY_URL && env.TWENTY_API_KEY)

async function twenty(env: Env, method: string, path: string, body?: unknown): Promise<unknown> {
  const r = await fetch(env.TWENTY_URL!.replace(/\/+$/, "") + "/rest/" + path, {
    method,
    headers: { authorization: "Bearer " + env.TWENTY_API_KEY, "content-type": "application/json", accept: "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  })
  const text = await r.text()
  if (!r.ok) throw new Error(`Twenty ${method} ${path}: ${r.status} ${text.slice(0, 300)}`)
  return text ? JSON.parse(text) : {}
}

// Twenty wraps records differently by endpoint and version ({data:{createPerson:{...}}},
// {data:{people:[...]}}, {data:{note:{...}}}). Take the first object with an id under data.
function firstId(v: unknown, depth = 0): string | null {
  if (!v || typeof v !== "object" || depth > 4) return null
  const o = v as Record<string, unknown>
  if (typeof o.id === "string") return o.id
  for (const x of Array.isArray(v) ? v : Object.values(o)) { const id = firstId(x, depth + 1); if (id) return id }
  return null
}

async function syncToTwenty(env: Env, row: Row): Promise<boolean> {
  const answers = JSON.parse(row.answers) as Answers
  const score: Score | null = row.score == null ? null
    : { total: row.score, band: row.band as Score["band"], holds: JSON.parse(row.holds || "[]"), breakdown: JSON.parse(row.breakdown || "{}") }
  let personId = row.twenty_person_id, noteId = row.twenty_note_id
  try {
    if (!personId) {
      const found = await twenty(env, "GET", "people?limit=1&filter=" + encodeURIComponent(`emails.primaryEmail[eq]:${row.email}`))
      personId = firstId((found as { data?: unknown }).data)
      if (!personId) {
        const [firstName, ...rest] = row.name.split(/\s+/)
        const created = await twenty(env, "POST", "people", { name: { firstName, lastName: rest.join(" ") }, emails: { primaryEmail: row.email } })
        personId = firstId((created as { data?: unknown }).data)
      }
      if (!personId) throw new Error("Twenty returned no person id")
      await env.DB.prepare("UPDATE submissions SET twenty_person_id = ? WHERE id = ?").bind(personId, row.id).run()
    }
    if (!noteId) {
      const title = `Intake: ${FORMS[row.form]}${row.company ? " – " + row.company : ""}${score ? ` (${score.total}/100)` : ""}`
      const created = await twenty(env, "POST", "notes", { title, bodyV2: { markdown: summary(row, answers, score).replace(/\n/g, "  \n") } })
      noteId = firstId((created as { data?: unknown }).data)
      if (!noteId) throw new Error("Twenty returned no note id")
      await env.DB.prepare("UPDATE submissions SET twenty_note_id = ? WHERE id = ?").bind(noteId, row.id).run()
      try { await twenty(env, "POST", "noteTargets", { noteId, personId }) }
      catch (e) { console.error("noteTarget link failed (note kept)", row.id, String(e)) }
    }
    await env.DB.prepare("UPDATE submissions SET sync_status = 'synced', synced_at = ?, sync_error = NULL, sync_attempts = sync_attempts + 1 WHERE id = ?")
      .bind(new Date().toISOString(), row.id).run()
    return true
  } catch (e) {
    const attempts = row.sync_attempts + 1
    await env.DB.prepare("UPDATE submissions SET sync_status = ?, sync_attempts = ?, sync_error = ? WHERE id = ?")
      .bind(attempts >= MAX_SYNC_ATTEMPTS ? "failed" : "retrying", attempts, String(e).slice(0, 500), row.id).run()
    return false
  }
}
