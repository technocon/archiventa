"""Generates public/privacy, public/terms and public/imprint from the texts below.
Placeholders in [[double brackets]] render highlighted so nothing unfinished goes live unnoticed.
Run: python3 legal/build-legal.py   (then npm run build)"""
import re, pathlib, html
ROOT = pathlib.Path(__file__).resolve().parent.parent
UPDATED = "2 December 2026"
BRAND = "Archiventa"

CSS = """:root{--bg:#050506;--fg:#f5f5f6;--mute:#a3a3ab;--dim:#77777f;--line:rgba(214,228,255,.13);--accent:#f0a878}
*{box-sizing:border-box}html,body{margin:0;background:var(--bg);color:var(--fg)}
body{font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;line-height:1.65;-webkit-font-smoothing:antialiased}
header,main,footer{max-width:760px;margin:0 auto;padding:0 20px}
header{display:flex;align-items:center;justify-content:space-between;padding-top:28px;padding-bottom:28px;border-bottom:1px solid var(--line)}
header a.brand{display:inline-flex;align-items:center;gap:10px;color:var(--fg);text-decoration:none;font-family:Georgia,"Times New Roman",serif;letter-spacing:.12em;text-transform:uppercase;font-size:15px}
header a.brand img{width:28px;height:28px;border-radius:6px}
header a.back{color:var(--mute);font-size:14px;text-decoration:none}header a.back:hover{color:var(--fg)}
main{padding-top:40px;padding-bottom:60px}
h1{font-family:Georgia,"Times New Roman",serif;font-weight:500;font-size:clamp(30px,6vw,42px);line-height:1.15;margin:0 0 8px}
.updated{color:var(--dim);font-size:13px;margin:0 0 32px}
h2{font-size:18px;margin:36px 0 10px;color:#fff}
p,li{color:#d6d6db;font-size:15.5px}ul{padding-left:20px}li{margin:4px 0}
a{color:var(--accent)}
dl{display:grid;grid-template-columns:minmax(140px,220px) 1fr;gap:8px 20px;margin:0}dt{color:var(--mute)}dd{margin:0}
@media(max-width:560px){dl{grid-template-columns:1fr}dd{margin-bottom:10px}}
mark.ph{background:rgba(240,168,120,.18);color:#ffd7bd;border:1px dashed rgba(240,168,120,.6);border-radius:4px;padding:0 4px}
footer{padding-top:22px;padding-bottom:40px;border-top:1px solid var(--line);display:flex;gap:20px;flex-wrap:wrap;font-size:13.5px}
footer a{color:var(--mute);text-decoration:none}footer a:hover,footer a[aria-current]{color:var(--fg)}"""

def ph(s):
    return re.sub(r"\[\[(.+?)\]\]", lambda m: f'<mark class="ph">[{m.group(1)}]</mark>', s)

def page(slug, title, body):
    links = [("/", "Home"), ("/privacy/", "Privacy"), ("/terms/", "Terms"), ("/imprint/", "Imprint")]
    foot = "".join(f'<a href="{h}"{" aria-current=page" if h==f"/{slug}/" else ""}>{l}</a>' for h, l in links)
    doc = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} | {BRAND}</title><meta name="robots" content="noindex"><meta name="theme-color" content="#050506">
<link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="canonical" href="https://archiventa.com/{slug}/">
<style>{CSS}</style></head><body>
<header><a class="brand" href="/"><img src="/favicon.svg" alt="">{BRAND}</a><a class="back" href="/">Back to site</a></header>
<main><h1>{title}</h1><p class="updated">Last updated: {UPDATED}</p>
{ph(body)}
</main><footer>{foot}</footer></body></html>"""
    out = ROOT / "public" / slug / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(doc)

ENTITY = "[[Legal entity name and legal form]]"
ADDRESS = "[[Registered address]]"
EMAIL = '<a href="mailto:hello@archiventa.com">hello@archiventa.com</a>'

page("privacy", "Privacy notice", f"""
<p>This notice explains what personal data {BRAND} processes when you visit archiventa.com or contact us, why, and what rights you have under the EU and UK General Data Protection Regulation (GDPR).</p>

<h2>1. Who is responsible</h2>
<p>The controller is {ENTITY}, {ADDRESS}. Contact for data protection questions: {EMAIL}.</p>
<p>[[If the company is established outside the EU: name and address of the EU representative under Art. 27 GDPR, and of the UK representative if relevant.]]</p>

<h2>2. Visiting the website</h2>
<p>The site is hosted on Cloudflare Workers. When you load a page, Cloudflare necessarily processes technical data: your IP address, the date and time, the page requested, the referring page, and your browser and device type. This is needed to deliver the site and protect it against abuse.</p>
<ul>
<li>Legal basis: our legitimate interest in a secure, working website (Art. 6(1)(f) GDPR).</li>
<li>Cloudflare, Inc. acts as our processor under its Data Processing Addendum. Retention of these logs follows Cloudflare's standard settings; we do not keep separate copies.</li>
</ul>
<p>The site uses <strong>no cookies, no analytics, and no advertising or tracking tools</strong>, and loads no third-party fonts. The only third-party script is Cloudflare Turnstile, which may load on the last step of the questionnaire to tell people from bots (see section 3).</p>

<h2>3. Enquiries</h2>
<p>The enquiry box on the home page passes what you type to the questionnaire at <a href="/intake/">/intake/</a> within your browser; it sends nothing to us. The questionnaire asks only for your own contact details and a description of the records, and it does not accept files. You send your answers in one of two ways:</p>
<ul>
<li><strong>Submit</strong>: your answers go directly to us when you press Submit on the last step. We store them in a database hosted by Cloudflare (Cloudflare D1, located in Western Europe), send ourselves a notification email, and copy them into our customer relationship management system (Twenty), which we run on our own server. To limit abuse we keep a one-way hash of your IP address combined with the date, which cannot be read back as your IP address. Where enabled, Cloudflare Turnstile checks that a person is submitting; Cloudflare processes technical data about your browser for this, as our processor.</li>
<li><strong>Send by email</strong>: if direct submission is unavailable, your own email program opens with your answers, and nothing reaches us unless you send that email.</li>
</ul>
<p>We process your name, email address, organisation and your answers to reply to you and, where relevant, to assess and prepare a possible brokerage engagement. To decide which opportunities to look at first, we give archive descriptions an internal score. The score only sets the order in which a person reviews them; it is not a decision about you.</p>
<ul>
<li>Legal basis: steps prior to entering a contract at your request (Art. 6(1)(b) GDPR), and our legitimate interest in answering business enquiries (Art. 6(1)(f) GDPR).</li>
<li>Email to our domain is received by Cloudflare Email Routing and forwarded to a mailbox hosted by Google (Gmail). We plan to move this mailbox to email hosting on Cloudflare and will update this notice when we do.</li>
<li>Questionnaire answers are stored in Cloudflare D1 and in our CRM, and also reach us by email.</li>
<li>We delete enquiries that do not lead to an engagement after [[24 months]], unless we must keep them longer by law.</li>
</ul>
<p><strong>Please describe archives, do not send them.</strong> We only work with descriptive metadata. Do not send files, samples, credentials, or personal data about employees, customers or other individuals. If you do, we will delete it.</p>

<h2>4. Business relationships</h2>
<p>If we work with you or your organisation (for example as an insolvency practitioner, adviser or buyer), we process business contact details and correspondence to run that relationship, based on the contract or our legitimate interest (Art. 6(1)(b) and (f) GDPR). Records are kept as long as commercial and tax law requires, typically [[6 to 10 years depending on jurisdiction]].</p>

<h2>5. Transfers outside the EU/EEA</h2>
<p>Cloudflare, Inc. is based in the United States and may process data there. Transfers rely on the EU-U.S. Data Privacy Framework, for which Cloudflare is certified, and on Standard Contractual Clauses. Google LLC, which hosts our mailbox, is also certified under the EU-U.S. Data Privacy Framework.</p>

<h2>6. Your rights</h2>
<p>You can ask for access to, correction or deletion of your personal data, restriction of processing, and a copy of data you provided in a portable format. You can object at any time to processing based on our legitimate interests. Write to {EMAIL}.</p>
<p>You also have the right to lodge a complaint with a data protection supervisory authority, in particular in the country where you live or work. Our lead authority is [[supervisory authority for the company's place of establishment]].</p>

<h2>7. No automated decisions</h2>
<p>We do not make decisions about you based solely on automated processing, and we do not sell personal data.</p>

<h2>8. Changes</h2>
<p>We will update this notice when our processing changes. The date at the top shows the current version.</p>
""")

page("terms", "Terms of use", f"""
<p>These terms govern your use of archiventa.com. They do not govern any brokerage engagement: those are covered by a separate written agreement.</p>

<h2>1. Who we are</h2>
<p>This website is operated by {ENTITY}, {ADDRESS} ("{BRAND}", "we"). Full details are in our <a href="/imprint/">imprint</a>.</p>

<h2>2. What we do, and do not do</h2>
<p>{BRAND} is an intermediary. We introduce authorised holders of business archives to qualified buyers. We do not buy, hold, copy, host or process archive contents, and we do not certify, warrant or guarantee that any archive can lawfully be licensed. Owners and buyers carry out their own diligence and contract directly with each other.</p>

<h2>3. No offer, no advice</h2>
<p>Content on this site is general information. It is not an offer to buy or sell anything, and it is not legal, tax or financial advice. Examples on the site are illustrative and do not describe actual transactions.</p>

<h2>4. What you send us</h2>
<p>Only send descriptions (metadata) of archives. Do not send files, samples, source code, credentials, confidential information or personal data. By describing an archive you confirm that you are entitled to share that description with us. Sending an enquiry does not create a client relationship or any obligation on either side.</p>

<h2>5. Intellectual property</h2>
<p>The {BRAND} name, logo and site content belong to us or our licensors. Parts of the site's code are based on the Mosaic Prompt Template by Kedhareswer Naidu, used under the MIT License; see <a href="/THIRD_PARTY_NOTICES.md">third-party notices</a>.</p>

<h2>6. Liability</h2>
<p>We provide the site as it is and may change or withdraw it at any time. We are not liable for indirect or consequential loss arising from use of the site. Nothing in these terms limits liability for intent, gross negligence, injury to life, body or health, or any other liability that cannot be limited under applicable law.</p>

<h2>7. External links</h2>
<p>We are not responsible for the content of websites we link to.</p>

<h2>8. Governing law</h2>
<p>These terms are governed by the laws of [[jurisdiction]]. Courts at [[place]] have jurisdiction for disputes with businesses. Mandatory consumer protection rules of your country of residence remain unaffected.</p>

<h2>9. Changes</h2>
<p>We may update these terms. The version published here applies from the date shown above.</p>
""")

page("imprint", "Imprint", f"""
<p>Information under § 5 of the German Digital Services Act (DDG), Article 3:15d of the Dutch Civil Code and equivalent rules.</p>
<dl>
<dt>Company</dt><dd>{ENTITY}</dd>
<dt>Address</dt><dd>{ADDRESS}</dd>
<dt>Represented by</dt><dd>[[Managing director(s) / directors]]</dd>
<dt>Email</dt><dd><a href="mailto:hello@archiventa.com">hello@archiventa.com</a></dd>
<dt>Telephone</dt><dd>[[Phone number]]</dd>
<dt>Commercial register</dt><dd>[[Register court or chamber of commerce, and registration number]]</dd>
<dt>VAT ID</dt><dd>[[VAT identification number, if any]]</dd>
<dt>Responsible for content</dt><dd>[[Name and address of the person responsible under § 18(2) MStV]]</dd>
</dl>

<h2>Dispute resolution</h2>
<p>We serve business clients and are neither willing nor obliged to take part in dispute resolution proceedings before a consumer arbitration board.</p>
""")
print("legal pages written")
