/*
 * Archiventa intake questionnaire. Plain JS, no dependencies, no storage on the device.
 *
 * Submission: on load the page asks the Worker (GET /api/intake) whether direct submission is
 * switched on. If it is, the answers are POSTed as JSON to /api/intake, which stores them in D1
 * and forwards them to Twenty CRM (see worker/index.ts):
 *   { form: "holder"|"adviser"|"buyer", version, answers: { fieldId: value }, labels: {...},
 *     turnstileToken?, website (honeypot, always empty for people) }
 * If it isn't, or the request fails, the answers become an email to CONTACT_EMAIL that the
 * visitor sends from their own mail program (nothing leaves the page until they do).
 * Field ids are stable: worker/score.ts and the internal scorecard rely on them.
 */
(function () {
  "use strict"
  var API = "/api/intake"
  var ENDPOINT = ""      // set to API once the Worker says direct submission is on
  var TS_KEY = null      // Turnstile site key, from the same answer
  var tsToken = ""
  var CONTACT_EMAIL = "hello@archiventa.com"
  var VERSION = "2026-12-01"

  var YEAR_NOW = new Date().getFullYear()

  var INDUSTRIES = ["B2B SaaS / software", "Telecoms", "Manufacturing / industrial", "Logistics / supply chain", "Retail / e-commerce", "Financial services / insurance", "Healthcare / life sciences", "Energy / utilities", "Media / publishing / gaming", "Legal / professional services", "Engineering / construction", "Public sector", "Other"]
  var COUNTRIES = ["Germany", "Netherlands", "United Kingdom", "Ireland", "France", "Belgium", "Austria", "Switzerland", "Nordics", "Southern Europe", "Central / Eastern Europe", "United States", "Canada", "Other"]
  var VOLUME = ["Under 10,000", "10,000 – 100,000", "100,000 – 1 million", "1 – 10 million", "Over 10 million", "Don't know"]
  var STORAGE = ["Under 10 GB", "10 – 100 GB", "100 GB – 1 TB", "1 – 10 TB", "Over 10 TB", "Don't know"]

  /* ---------- question sets ---------- */

  var contactStep = function (extra) {
    return {
      title: "Contact details",
      intro: "So we can reply. This is the only personal data we ask for.",
      fields: [
        { id: "name", label: "Full name", type: "text", required: true, autocomplete: "name" },
        { id: "email", label: "Work email", type: "email", required: true, autocomplete: "email" },
        { id: "organisation", label: "Your firm or organisation", type: "text", required: true, autocomplete: "organization" },
      ].concat(extra || []).concat([{ id: "referredBy", label: "Referred by", type: "text", hint: "Person or firm, if anyone." }]),
    }
  }

  var FORMS = {
    holder: [
      contactStep([
        { id: "capacity", label: "Your role in relation to the archive", type: "select", required: true, options: ["Insolvency officeholder (liquidator, administrator, receiver, trustee)", "Investor or fund that owned the company", "Acquirer or parent company", "Former director or founder", "Adviser acting for the holder", "Other"] },
      ]),
      {
        title: "The company and who can license",
        intro: "Authority comes first: closing a company does not make its records ownerless.",
        fields: [
          { id: "company", label: "Company whose records these are", type: "text", required: true, hint: "Use a placeholder such as \"Company A\" if the name is confidential at this stage." },
          { row: [
            { id: "companyCountry", label: "Country of registration", type: "select", required: true, options: COUNTRIES },
            { id: "industry", label: "Industry", type: "select", required: true, options: INDUSTRIES },
          ] },
          { id: "status", label: "Current status of the company", type: "radio", required: true, options: ["In liquidation, administration or receivership", "Dissolved or struck off", "Acquired: records held by the acquirer", "Wound down solvently", "Still trading: a closed product line or legacy system"] },
          { id: "authority", label: "Who has authority to license the records today?", type: "radio", required: true, options: ["An appointed insolvency officeholder", "The acquirer or parent company", "Shareholders or the fund", "Former directors", "Not yet clear"] },
          { when: function (d) { return d.status === "In liquidation, administration or receivership" || d.authority === "An appointed insolvency officeholder" }, row: [
            { id: "procedure", label: "Procedure and court or case number", type: "text", hint: "For example: CVL, Insolvenzverfahren, faillissement. Case number if public." },
            { id: "appointed", label: "Date of appointment", type: "date" },
          ] },
          { row: [
            { id: "yearsFrom", label: "Company operated from (year)", type: "year" },
            { id: "yearsTo", label: "Until (year)", type: "year" },
          ] },
          { id: "teamSize", label: "Largest headcount", type: "select", options: ["1–10", "11–50", "51–250", "251–1,000", "Over 1,000", "Don't know"] },
        ],
      },
      {
        title: "The records",
        intro: "Describe what exists. Do not paste content from the records.",
        fields: [
          { id: "systems", label: "Which systems hold the records?", type: "checks", required: true, cols: true, hint: "Select all that apply.", options: ["Email archives", "Chat (Slack, Teams, Mattermost)", "Documents (Google Drive, Microsoft 365, Box)", "Wikis (Confluence, Notion)", "Tickets and projects (Jira, Linear, Asana)", "Support desk (Zendesk, Intercom, Freshdesk)", "Source code and issue trackers (GitHub, GitLab)", "CRM (Salesforce, HubSpot)", "ERP and finance exports", "Manuals, specifications, process documents", "Machine, sensor or log data", "Other"] },
          { id: "functions", label: "Which teams or functions do they cover?", type: "checks", required: true, cols: true, options: ["Engineering / R&D", "Product", "Customer support", "Sales and marketing", "Operations / logistics", "Manufacturing / quality", "Finance", "HR / people", "Legal / compliance"] },
          { id: "languages", label: "Languages", type: "text", required: true, hint: "For example: German and English." },
          { id: "description", label: "Short description", type: "textarea", required: true, max: 1500, hint: "What a buyer would find useful, in your own words. 3–6 sentences is plenty." },
        ],
      },
      {
        title: "Dates and volume",
        intro: "Estimates are fine. Volume questions are optional.",
        fields: [
          { row: [
            { id: "earliest", label: "Earliest records (year)", type: "year", required: true },
            { id: "latest", label: "Latest records (year)", type: "year", required: true },
          ] },
          { id: "completeness", label: "How complete is the record over that period?", type: "radio", required: true, options: ["Unbroken across the whole period", "Mostly continuous, with gaps during tool changes", "Fragmented or sporadic", "Don't know"] },
          { row: [
            { id: "volDocs", label: "Documents", type: "select", options: VOLUME },
            { id: "volMessages", label: "Messages or emails", type: "select", options: VOLUME },
          ] },
          { row: [
            { id: "volTickets", label: "Tickets or issues", type: "select", options: VOLUME },
            { id: "storage", label: "Total storage", type: "select", options: STORAGE },
          ] },
        ],
      },
      {
        title: "Quality and access",
        intro: "Context is what makes old records valuable for AI work.",
        fields: [
          { id: "linking", label: "Do records in different systems link to each other?", type: "radio", required: true, hint: "For example, a chat thread that links to a ticket or a specification.", options: ["Often", "Sometimes", "Rarely or never", "Don't know"] },
          { id: "metadata", label: "Which details survive?", type: "checks", cols: true, options: ["Exact timestamps", "Reply threads and parent–child links", "Consistent author or role IDs", "Version history", "Folder structure", "Not sure yet"] },
          { id: "location", label: "Where are the records now?", type: "radio", required: true, options: ["Already exported to drives or cloud storage", "Still live in active accounts", "Frozen in inactive or suspended accounts", "On physical servers or backup media", "Don't know"] },
        ],
      },
      {
        title: "Rights and sensitive information",
        intro: "Honest answers here speed things up. An unresolved issue is a reason to pause, not to reject.",
        fields: [
          { id: "personalData", label: "Does the archive contain personal data?", type: "checks", required: true, hint: "Select all that apply.", options: ["Employee data (names, HR, internal messages)", "Customer or end-user data", "Special-category data (health, biometrics and similar)", "No personal data that we know of", "Not sure"] },
          { id: "subjectRegions", label: "Where are the people in it mainly based?", type: "checks", cols: true, options: ["EU / EEA", "United Kingdom", "United States", "Elsewhere", "Not applicable"] },
          { id: "confidentiality", label: "Are any records covered by confidentiality obligations to third parties?", type: "radio", required: true, hint: "For example, customer contracts or NDAs with partners.", options: ["Yes", "No", "Not sure"] },
          { id: "priorDeals", label: "Has any of this data been sold, licensed or promised before?", type: "radio", required: true, options: ["Yes", "No", "Not sure"] },
          { id: "exclusions", label: "Anything that must stay out of scope?", type: "textarea", max: 800, hint: "Systems, teams, customers or material you would exclude." },
          { id: "timing", label: "Any deadline we should know about?", type: "text", hint: "For example, data must be destroyed or a case closes by a certain date." },
        ],
      },
    ],

    adviser: [
      contactStep([
        { id: "firmType", label: "Type of firm", type: "select", required: true, options: ["Insolvency or restructuring practice", "Law firm", "Accountancy firm", "IT asset disposal / data-centre decommissioning", "Investment or advisory firm", "Other"] },
      ]),
      {
        title: "The matter",
        intro: "No client names needed at this stage.",
        fields: [
          { row: [
            { id: "companyCountry", label: "Jurisdiction", type: "select", required: true, options: COUNTRIES },
            { id: "industry", label: "Industry", type: "select", required: true, options: INDUSTRIES },
          ] },
          { id: "status", label: "Status", type: "radio", required: true, options: ["Formal insolvency procedure", "Solvent wind-down", "Acquisition or carve-out", "Decommissioning of systems or hardware", "Other"] },
          { id: "description", label: "What records exist, roughly?", type: "textarea", required: true, max: 1200, hint: "Systems, years covered, languages and approximate volume." },
          { id: "clientAware", label: "Does your client know you are contacting us?", type: "radio", required: true, options: ["Yes", "Not yet", "I'm exploring options first"] },
          { id: "timing", label: "Timing or deadlines", type: "text" },
          { id: "terms", label: "Interested in written referral terms?", type: "radio", options: ["Yes", "No", "Discuss later"] },
        ],
      },
    ],

    buyer: [
      contactStep([
        { id: "orgType", label: "Type of organisation", type: "select", required: true, options: ["Foundation-model developer", "Data or evaluation provider", "Domain-specific AI company", "Research institution", "Enterprise AI team", "Other"] },
      ]),
      {
        title: "Your requirements",
        intro: "Written criteria let us match anonymised profiles to you.",
        fields: [
          { id: "use", label: "Intended use", type: "checks", required: true, cols: true, options: ["Pre-training", "Fine-tuning", "Evaluation or benchmarks", "Retrieval / grounding", "Agent or workflow training", "Research"] },
          { id: "domains", label: "Domains and record types", type: "textarea", required: true, max: 1000, hint: "For example: manufacturing process documentation, support tickets with resolutions, engineering design discussions." },
          { row: [
            { id: "languages", label: "Languages", type: "text", required: true },
            { id: "period", label: "Time period", type: "text", hint: "For example: pre-2020 only." },
          ] },
          { id: "volume", label: "Minimum useful volume", type: "text" },
          { id: "compliance", label: "Compliance requirements", type: "checks", cols: true, options: ["No personal data at all", "Personal data acceptable if anonymised", "EU-only data subjects", "Documented chain of title", "Commercial use permitted", "Exclusive licence wanted"] },
          { row: [
            { id: "timing", label: "Timing", type: "select", options: ["Now", "Within 3 months", "3–12 months", "Exploring"] },
            { id: "budget", label: "Budget range per dataset", type: "select", options: ["Under €50k", "€50k – €250k", "€250k – €1m", "Over €1m", "Prefer not to say"] },
          ] },
        ],
      },
    ],
  }

  var FINAL = {
    title: "Review and send",
    intro: "Check your answers. Nothing is sent until you confirm.",
    fields: [
      { id: "confirmMetadata", label: "Confirmations", type: "checks", required: true, requireAll: true, options: ["I have described records, not attached or pasted their contents", "I have not included personal data about anyone other than myself"] },
    ],
  }

  var FORM_NAMES = { holder: "Archive holder", adviser: "Adviser referral", buyer: "AI buyer requirements" }
  var NEXT = {
    holder: ["We confirm who holds authority to license the archive.", "Rights and privacy screening, on the metadata you gave us.", "If it qualifies, an anonymised profile is matched to buyers.", "Owner and buyer sign the NDA and licence directly."],
    adviser: ["We reply within two working days.", "If the matter fits, we agree referral terms in writing.", "Your client keeps control of the archive throughout."],
    buyer: ["We confirm your criteria and permitted uses.", "Matching archives are sent to you as anonymised profiles.", "Diligence, samples and the licence happen directly with the owner."],
  }

  /* ---------- state ---------- */

  var app = document.getElementById("app")
  var params = new URLSearchParams(location.search)
  var role = FORMS[params.get("role")] ? params.get("role") : "holder"
  var data = { holder: {}, adviser: {}, buyer: {} }
  var stepIdx = 0

  /* Text typed into the home page prompt box arrives in the URL fragment (#prefill=...),
     which is never sent to a server. Read it once, then remove it from the address bar. */
  var PREFILL_FIELD = { holder: "description", adviser: "description", buyer: "domains" }
  var prefill = ""
  try {
    var hp = new URLSearchParams(location.hash.slice(1))
    prefill = (hp.get("prefill") || "").trim()
    if (location.hash) history.replaceState(null, "", location.pathname + location.search)
  } catch (e) { prefill = "" }
  function findField(r, id) {
    for (var i = 0; i < FORMS[r].length; i++) {
      var all = []
      FORMS[r][i].fields.forEach(function (f) { if (f.row) all = all.concat(f.row); else all.push(f) })
      for (var j = 0; j < all.length; j++) if (all[j].id === id) return { step: i, field: all[j] }
    }
    return null
  }
  function prefillStep(r) { var hit = findField(r, PREFILL_FIELD[r]); return hit ? hit.step : -1 }
  function applyPrefill(r) {
    if (!prefill) return
    var id = PREFILL_FIELD[r], hit = findField(r, id), max = (hit && hit.field.max) || 1500
    if (!data[r][id]) data[r][id] = prefill.slice(0, max)
  }

  function steps() { return FORMS[role].concat([FINAL]) }
  function flat(fields, d) {
    var out = []
    fields.forEach(function (f) {
      if (f.when && !f.when(d)) return
      if (f.row) f.row.forEach(function (g) { out.push(g) })
      else out.push(f)
    })
    return out
  }

  /* ---------- rendering ---------- */

  function el(tag, attrs, kids) {
    var n = document.createElement(tag)
    for (var k in attrs || {}) {
      if (attrs[k] === false || attrs[k] == null) continue
      if (k === "text") n.textContent = attrs[k]
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k])
      else n.setAttribute(k, attrs[k] === true ? "" : attrs[k])
    }
    ;(kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c) })
    return n
  }

  function labelKids(f) {
    return [f.label, f.required ? el("span", { class: "req", "aria-hidden": "true", text: "*" }) : null]
  }

  function renderField(f, d) {
    var id = "f-" + f.id
    var hintId = f.hint ? id + "-hint" : null
    var errId = id + "-err"
    var describedby = [hintId, errId].filter(Boolean).join(" ")
    var v = d[f.id]
    var wrap, control
    if (f.type === "radio" || f.type === "checks") {
      wrap = el("fieldset", { class: "field", "data-id": f.id, "aria-describedby": describedby })
      wrap.appendChild(el("legend", null, labelKids(f)))
      var box = el("div", { class: "choices" + (f.cols ? " cols" : "") })
      f.options.forEach(function (o, i) {
        var checked = f.type === "radio" ? v === o : Array.isArray(v) && v.indexOf(o) >= 0
        var input = el("input", { type: f.type === "radio" ? "radio" : "checkbox", name: id, value: o, id: id + "-" + i, checked: checked })
        input.addEventListener("change", function () {
          if (f.type === "radio") d[f.id] = o
          else {
            var arr = Array.isArray(d[f.id]) ? d[f.id].slice() : []
            if (input.checked) arr.push(o); else arr = arr.filter(function (x) { return x !== o })
            d[f.id] = arr
          }
          clearErr(wrap)
          if (stepHasConditions()) rerenderKeepFocus(input.id)
        })
        box.appendChild(el("label", { class: "choice", for: id + "-" + i }, [input, el("span", { text: o })]))
      })
      wrap.appendChild(box)
      if (f.hint) wrap.appendChild(el("span", { class: "hint", id: hintId, text: f.hint }))
    } else {
      wrap = el("div", { class: "field", "data-id": f.id })
      wrap.appendChild(el("label", { for: id }, labelKids(f)))
      var common = { id: id, name: f.id, "aria-describedby": describedby, autocomplete: f.autocomplete || "off" }
      if (f.type === "select") {
        control = el("select", common, [el("option", { value: "", text: "Select…" })].concat(f.options.map(function (o) { return el("option", { value: o, text: o, selected: v === o }) })))
      } else if (f.type === "textarea") {
        common.maxlength = f.max || 2000
        control = el("textarea", common)
        control.value = v || ""
      } else if (f.type === "year") {
        common.type = "number"; common.inputmode = "numeric"; common.min = 1950; common.max = YEAR_NOW; common.placeholder = "YYYY"
        control = el("input", common)
        control.value = v || ""
      } else {
        common.type = f.type === "email" ? "email" : f.type === "date" ? "date" : "text"
        common.maxlength = 200
        control = el("input", common)
        control.value = v || ""
      }
      var save = function () { d[f.id] = control.value.trim(); clearErr(wrap) }
      control.addEventListener("input", save)
      control.addEventListener("change", save)
      wrap.appendChild(control)
      if (f.hint) wrap.appendChild(el("span", { class: "hint", id: hintId, text: f.hint }))
    }
    wrap.appendChild(el("p", { class: "err", id: errId, hidden: true }))
    return wrap
  }

  function stepHasConditions() { return steps()[stepIdx].fields.some(function (f) { return !!f.when }) }
  function rerenderKeepFocus(focusId) {
    render(false)
    var n = document.getElementById(focusId)
    if (n) n.focus({ preventScroll: true })
  }

  function render(scroll) {
    var all = steps()
    var s = all[stepIdx]
    var d = data[role]
    app.innerHTML = ""
    var card = el("form", { class: "card", novalidate: true, "aria-labelledby": "step-title" })
    card.addEventListener("submit", function (e) { e.preventDefault(); next() })
    card.appendChild(el("div", { class: "progress" }, [
      el("span", { text: "Step " + (stepIdx + 1) + " of " + all.length }),
      el("div", { class: "bar", "aria-hidden": "true" }, [el("i", { style: "width:" + Math.round(((stepIdx + 1) / all.length) * 100) + "%" })]),
    ]))
    card.appendChild(el("h2", { id: "step-title", tabindex: "-1", text: s.title }))
    if (s.intro) card.appendChild(el("p", { class: "step-intro", text: s.intro }))
    var ps = prefill ? prefillStep(role) : -1
    if (stepIdx === 0 && ps > 0 && d[PREFILL_FIELD[role]] && prefill.indexOf(d[PREFILL_FIELD[role]]) === 0) {
      card.appendChild(el("p", { class: "notice", text: "We have carried over what you wrote on the home page. You will find it in step " + (ps + 1) + ", where you can edit it." }))
    }
    if (s === FINAL) {
      card.appendChild(renderReview())
      if (!ENDPOINT) card.appendChild(el("p", { class: "notice", text: "Sending opens your own email program with these answers addressed to " + CONTACT_EMAIL + ". Nothing reaches us until you press send there." }))
      else {
        card.appendChild(el("div", { class: "hp", "aria-hidden": "true" }, [el("label", { for: "f-website", text: "Leave this empty" }), el("input", { type: "text", id: "f-website", name: "website", tabindex: "-1", autocomplete: "off" })]))
        if (TS_KEY) { var ts = el("div", { class: "turnstile" }); card.appendChild(ts); mountTurnstile(ts) }
      }
    }
    s.fields.forEach(function (f) {
      if (f.when && !f.when(d)) return
      if (f.row) card.appendChild(el("div", { class: "row" }, f.row.map(function (g) { return renderField(g, d) })))
      else card.appendChild(renderField(f, d))
    })
    card.appendChild(el("div", { class: "actions" }, [
      el("button", { type: "button", class: "btn ghost", hidden: stepIdx === 0, onclick: back, text: "Back" }),
      el("button", { type: "submit", class: "btn solid" + (s === FINAL ? " send" : ""), text: s === FINAL ? (ENDPOINT ? "Submit" : "Send by email") : "Continue" }),
    ]))
    app.appendChild(card)
    if (scroll) {
      app.scrollIntoView({ behavior: "smooth", block: "start" })
      var t = document.getElementById("step-title")
      if (t) t.focus({ preventScroll: true })
    }
  }

  function renderReview() {
    var wrap = el("div", { class: "review" })
    var d = data[role]
    FORMS[role].forEach(function (s, i) {
      var dl = el("dl")
      flat(s.fields, d).forEach(function (f) {
        var v = d[f.id]
        if (v == null || v === "" || (Array.isArray(v) && !v.length)) return
        dl.appendChild(el("dt", { text: f.label }))
        dl.appendChild(el("dd", { text: Array.isArray(v) ? v.join("; ") : v }))
      })
      var edit = el("button", { type: "button", class: "btn ghost sm", text: "Edit", onclick: function () { stepIdx = i; render(true) } })
      wrap.appendChild(el("h3", null, [s.title + " ", edit]))
      wrap.appendChild(dl)
    })
    return wrap
  }

  /* ---------- validation ---------- */

  function clearErr(wrap) {
    wrap.classList.remove("invalid")
    var p = wrap.querySelector(".err"); if (p) { p.hidden = true; p.textContent = "" }
    var c = wrap.querySelector("input,select,textarea"); if (c) c.removeAttribute("aria-invalid")
  }
  function setErr(f, msg) {
    var wrap = app.querySelector('[data-id="' + f.id + '"]')
    if (!wrap) return
    wrap.classList.add("invalid")
    var p = wrap.querySelector(".err"); p.hidden = false; p.textContent = msg
    var c = wrap.querySelector("input,select,textarea"); if (c) c.setAttribute("aria-invalid", "true")
  }

  function validate() {
    var d = data[role]
    var bad = []
    flat(steps()[stepIdx].fields, d).forEach(function (f) {
      var v = d[f.id]
      var empty = v == null || v === "" || (Array.isArray(v) && !v.length)
      if (f.required && empty) return bad.push([f, f.type === "checks" ? "Please choose at least one option." : f.type === "radio" ? "Please choose an option." : "Please fill this in."])
      if (f.requireAll && (!Array.isArray(v) || v.length < f.options.length)) return bad.push([f, "Please confirm both statements."])
      if (empty) return
      if (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return bad.push([f, "Please enter a valid email address."])
      if (f.type === "year") {
        var y = parseInt(v, 10)
        if (!(y >= 1950 && y <= YEAR_NOW)) return bad.push([f, "Please enter a year between 1950 and " + YEAR_NOW + "."])
      }
    })
    var pairs = [["earliest", "latest"], ["yearsFrom", "yearsTo"]]
    pairs.forEach(function (p) {
      if (d[p[0]] && d[p[1]] && parseInt(d[p[0]], 10) > parseInt(d[p[1]], 10)) {
        var f = flat(steps()[stepIdx].fields, d).filter(function (x) { return x.id === p[1] })[0]
        if (f) bad.push([f, "This year is before the start year."])
      }
    })
    bad.forEach(function (b) { setErr(b[0], b[1]) })
    if (bad.length) {
      var first = app.querySelector('[data-id="' + bad[0][0].id + '"] input, [data-id="' + bad[0][0].id + '"] select, [data-id="' + bad[0][0].id + '"] textarea')
      if (first) first.focus()
    }
    return !bad.length
  }

  /* ---------- navigation and sending ---------- */

  function next() {
    if (!validate()) return
    if (stepIdx < steps().length - 1) { stepIdx++; render(true) } else send()
  }
  function back() { if (stepIdx > 0) { stepIdx--; render(true) } }

  function payload() {
    var d = data[role], answers = {}, labels = {}
    steps().forEach(function (s) {
      flat(s.fields, d).forEach(function (f) {
        var v = d[f.id]
        if (v == null || v === "" || (Array.isArray(v) && !v.length)) return
        answers[f.id] = v; labels[f.id] = f.label
      })
    })
    return { form: role, version: VERSION, answers: answers, labels: labels }
  }

  function summaryText(p) {
    var lines = ["Archiventa intake: " + FORM_NAMES[role], "Form version " + VERSION, ""]
    FORMS[role].forEach(function (s) {
      var sec = []
      flat(s.fields, data[role]).forEach(function (f) {
        var v = p.answers[f.id]
        if (v == null) return
        sec.push(f.label + ": " + (Array.isArray(v) ? v.join("; ") : v))
      })
      if (sec.length) lines.push("== " + s.title + " ==", sec.join("\n"), "")
    })
    return lines.join("\n")
  }

  function send() {
    var p = payload()
    if (ENDPOINT) {
      if (TS_KEY && !tsToken) return alertBox("Please complete the check above, then press Submit.")
      var btn = app.querySelector('button[type="submit"]')
      var hp = document.getElementById("f-website")
      btn.disabled = true; btn.textContent = "Sending…"
      var body = Object.assign({}, p, { turnstileToken: tsToken, website: hp ? hp.value : "" })
      fetch(ENDPOINT, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
        .then(function (r) {
          if (r.ok) return done(p, true)
          if (r.status === 429) { btn.disabled = false; btn.textContent = "Submit"; return alertBox("Too many submissions from this connection. Please try again in an hour, or email " + CONTACT_EMAIL + ".") }
          if (r.status === 403 && TS_KEY) { btn.disabled = false; btn.textContent = "Submit"; tsToken = ""; if (window.turnstile) window.turnstile.reset(); return alertBox("The check didn't go through. Please complete it again and press Submit.") }
          throw new Error(r.status)
        })
        .catch(function () {
          // Fall back to email so nothing is lost.
          ENDPOINT = ""; render(false)
          alertBox("We couldn't submit your answers directly. Press \"Send by email\" to send them from your own email program instead.")
        })
      return
    }
    var subject = "Intake: " + FORM_NAMES[role] + (p.answers.company ? " – " + p.answers.company : p.answers.organisation ? " – " + p.answers.organisation : "")
    var href = "mailto:" + CONTACT_EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(summaryText(p))
    done(p, false)
    window.location.href = href
  }

  function alertBox(msg) {
    var n = el("p", { class: "err", role: "alert", text: msg })
    app.querySelector(".actions").before(n)
  }

  function done(p, viaEndpoint) {
    app.innerHTML = ""
    var text = summaryText(p)
    var copyBtn = el("button", { type: "button", class: "btn ghost", text: "Copy answers", onclick: function () {
      ;(navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { copyBtn.textContent = "Copied" }, function () { copyBtn.textContent = "Select the text below and copy it" })
    } })
    app.appendChild(el("div", { class: "card done" }, [
      el("h2", { id: "step-title", tabindex: "-1", text: viaEndpoint ? "Thank you. We have your answers." : "Your email is ready to send" }),
      el("p", { class: "step-intro", text: viaEndpoint ? "We will reply by email." : "Your email program should have opened with your answers addressed to " + CONTACT_EMAIL + ". Press send there. If nothing opened, copy your answers and email them to us." }),
      viaEndpoint ? null : el("div", { class: "actions", style: "justify-content:flex-start;margin:0 0 14px" }, [copyBtn, el("a", { class: "btn ghost", href: "mailto:" + CONTACT_EMAIL, text: "Open a blank email" })]),
      viaEndpoint ? null : el("pre", { class: "summary", text: text }),
      el("h3", { text: "What happens next", style: "margin:22px 0 6px" }),
      el("ol", null, NEXT[role].map(function (s) { return el("li", { text: s }) })),
    ]))
    var t = document.getElementById("step-title"); if (t) t.focus()
  }

  /* ---------- direct submission and Turnstile ---------- */

  function mountTurnstile(box) {
    function go() { window.turnstile.render(box, { sitekey: TS_KEY, theme: "dark", callback: function (t) { tsToken = t }, "expired-callback": function () { tsToken = "" }, "error-callback": function () { tsToken = "" } }) }
    tsToken = ""
    if (window.turnstile) return go()
    var s = document.createElement("script")
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
    s.async = true
    s.onload = go
    document.head.appendChild(s)
  }

  if (window.fetch) fetch(API, { headers: { accept: "application/json" } })
    .then(function (r) { return r.ok ? r.json() : null })
    .then(function (c) {
      if (!c || !c.enabled) return
      ENDPOINT = API; TS_KEY = c.turnstileSiteKey || null
      if (steps()[stepIdx] === FINAL) render(false)
    })
    .catch(function () {})

  /* ---------- role switch ---------- */

  var roleBtns = document.querySelectorAll(".roles [data-role]")
  function setRole(r, scroll) {
    role = r; stepIdx = 0
    applyPrefill(r)
    roleBtns.forEach(function (b) { b.setAttribute("aria-checked", String(b.getAttribute("data-role") === r)); b.tabIndex = b.getAttribute("data-role") === r ? 0 : -1 })
    var u = new URL(location.href); u.searchParams.set("role", r); history.replaceState(null, "", u)
    render(scroll)
  }
  roleBtns.forEach(function (b, i) {
    b.addEventListener("click", function () { setRole(b.getAttribute("data-role"), false) })
    b.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "ArrowDown" && e.key !== "ArrowUp") return
      e.preventDefault()
      var j = (i + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : roleBtns.length - 1)) % roleBtns.length
      roleBtns[j].focus(); setRole(roleBtns[j].getAttribute("data-role"), false)
    })
  })
  setRole(role, false)
})()
