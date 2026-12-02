// The 100-point archive qualification score from section 11 of the business plan.
// The weights come from the plan; the point rules inside each criterion are a proposal
// awaiting Roger's sign-off. The same rules drive the internal scorecard artifact.
// Only holder submissions are scored: advisers and buyers don't describe one archive in detail.

export type Answers = Record<string, string | string[]>

const str = (a: Answers, k: string): string => (typeof a[k] === "string" ? (a[k] as string) : "")
const list = (a: Answers, k: string): string[] => (Array.isArray(a[k]) ? (a[k] as string[]) : [])
const pick = (map: Record<string, number>, v: string): number => map[v] ?? 0

const INDUSTRY: Record<string, number> = {
  "B2B SaaS / software": 8, "Manufacturing / industrial": 8, "Logistics / supply chain": 7, Telecoms: 7,
  "Legal / professional services": 6, "Retail / e-commerce": 6, "Engineering / construction": 6,
  "Financial services / insurance": 5, "Energy / utilities": 5, "Media / publishing / gaming": 5,
  "Healthcare / life sciences": 3, "Public sector": 2, Other: 3,
}
const SPECIAL = "Special-category data (health, biometrics and similar)"

type Criterion = { key: string; name: string; max: number; calc: (a: Answers) => number }

export const CRITERIA: Criterion[] = [
  { key: "authority", name: "Legal authority and rights clarity", max: 25, calc: a => {
    // From the form alone, authority is claimed, never verified: verified authority (25) is set by hand later.
    const v = str(a, "authority")
    let p = ["An appointed insolvency officeholder", "The acquirer or parent company"].includes(v) ? 18
      : ["Shareholders or the fund", "Former directors"].includes(v) ? 10 : 0
    p -= pick({ Yes: 6, "Not sure": 3 }, str(a, "priorDeals"))
    p -= pick({ Yes: 6, "Not sure": 3 }, str(a, "confidentiality"))
    return Math.max(0, p)
  } },
  { key: "completeness", name: "Completeness and integrity", max: 15, calc: a =>
    pick({ "Unbroken across the whole period": 9, "Mostly continuous, with gaps during tool changes": 6, "Fragmented or sporadic": 2, "Don't know": 3 }, str(a, "completeness")) +
    pick({ Often: 3, Sometimes: 2, "Rarely or never": 0, "Don't know": 1 }, str(a, "linking")) +
    Math.min(3, list(a, "metadata").filter(x => x !== "Not sure yet").length) },
  { key: "depth", name: "Historical depth", max: 10, calc: a => {
    const e = parseInt(str(a, "earliest"), 10), l = parseInt(str(a, "latest"), 10)
    if (!e || !l || l < e) return 0
    const s = l - e
    return s >= 15 ? 10 : s >= 10 ? 8 : s >= 5 ? 6 : s >= 2 ? 3 : 1
  } },
  { key: "diversity", name: "Operational diversity", max: 10, calc: a => {
    const band = (n: number) => (n >= 6 ? 5 : n >= 4 ? 4 : n >= 2 ? 2 : n)
    return band(list(a, "systems").length) + band(list(a, "functions").length)
  } },
  { key: "scale", name: "Company scale", max: 10, calc: a =>
    pick({ "1–10": 2, "11–50": 4, "51–250": 6, "251–1,000": 8, "Over 1,000": 10, "Don't know": 3 }, str(a, "teamSize")) },
  { key: "demand", name: "Industry demand", max: 10, calc: a => pick(INDUSTRY, str(a, "industry")) },
  { key: "access", name: "Technical accessibility", max: 10, calc: a =>
    pick({ "Already exported to drives or cloud storage": 10, "Frozen in inactive or suspended accounts": 7, "Still live in active accounts": 6, "On physical servers or backup media": 4, "Don't know": 2 }, str(a, "location")) },
  { key: "language", name: "Language/geographic relevance", max: 5, calc: a => {
    const parts = str(a, "languages").split(/,|;|\/|\band\b|&/i).map(x => x.trim()).filter(Boolean)
    if (!parts.length) return 0
    const isEn = (x: string) => /^(english|en)$/i.test(x)
    const en = parts.some(isEn), other = parts.filter(x => !isEn(x)).length
    return en && other ? 5 : other >= 2 ? 4 : 3
  } },
  { key: "privacy", name: "Privacy and regulatory risk", max: 5, calc: a => {
    const v: Record<string, number> = { [SPECIAL]: 0, "Customer or end-user data": 2, "Employee data (names, HR, internal messages)": 3, "Not sure": 1, "No personal data that we know of": 5 }
    const pd = list(a, "personalData")
    return pd.length ? Math.min(...pd.map(x => v[x] ?? 1)) : 0
  } },
]

export type Score = { total: number; band: "priority" | "review" | "decline" | "hold"; holds: string[]; breakdown: Record<string, number> }

export function scoreHolder(a: Answers): Score {
  const breakdown: Record<string, number> = {}
  let total = 0
  for (const c of CRITERIA) {
    const p = Math.max(0, Math.min(c.max, c.calc(a)))
    breakdown[c.key] = p
    total += p
  }
  const holds: string[] = []
  const auth = str(a, "authority")
  if (!auth || auth === "Not yet clear") holds.push("Unresolved authority")
  if (list(a, "personalData").includes(SPECIAL)) holds.push("Special-category data: needs counsel review")
  const band = holds.length ? "hold" : total >= 80 ? "priority" : total >= 65 ? "review" : "decline"
  return { total, band, holds, breakdown }
}

export const BAND_LABEL: Record<Score["band"], string> = {
  priority: "Priority (80+): buyer matching after legal sign-off",
  review: "Review gaps (65–79): remediation plan before circulation",
  decline: "Below 65: hold or decline",
  hold: "Automatic hold",
}
