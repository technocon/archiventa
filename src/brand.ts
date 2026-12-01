/*
 * Everything that names the company or speaks for it lives in this file.
 * To swap the brand, change BRAND_NAME and LOGO_HEADER (and, if you like, the email and
 * accent). The page title, logo mark, header, footer wordmark and the copy
 * below all follow it.
 *
 * Copy is drawn from the AI Archive Brokerage business plan and strategy
 * deck (17 Nov 2026). It deliberately avoids claiming buyer demand, rights
 * clearance or any completed deal, per the plan's go-to-market rules.
 */
import type { MosaicPromptTemplateProps } from "@/components/ui/mosaic-site"

export const BRAND_NAME = "Archiventa"

/** Header logo: horizontal lockup, quill A + ARCHIVENTA in Cinzel Medium, white. Stacked and wordmark-only versions are in src/assets. */
export const LOGO_HEADER = new URL("./assets/archiventa-horizontal-cinzel-white.svg", import.meta.url).href

/** Footer icon: the quill A cut from the logo, in white. */
export const ICON_FOOTER = new URL("./assets/archiventa-mark-white.svg", import.meta.url).href

/** Leave empty until a domain and mailbox exist. While empty, the enquiry form says it is a preview and sends nothing. */
export const CONTACT_EMAIL = "hello@archiventa.com"

export const SITE_DESCRIPTION =
  "A specialist brokerage connecting authorised holders of historical business archives with AI developers. Broker, never custodian."

const B = BRAND_NAME

export const siteProps: MosaicPromptTemplateProps = {
  brand: B,
  logoSrc: LOGO_HEADER,
  iconSrc: ICON_FOOTER,
  accent: "ember",
  contactEmail: CONTACT_EMAIL,

  headline: ["Archive rights", "brokered for AI"],
  subhead:
    "Closed companies leave records that AI developers need. We connect the people with authority to license them to qualified buyers, and we never take custody of the data.",

  prompts: [
    "Chapter 7 trustee for a closed SaaS company: nine years of support tickets and product docs...",
    "Fund with two exited Midwest logistics companies: maintenance histories, manuals and process documentation...",
    "AI lab: we need U.S. manufacturing process records, ideally pre-2020, for model evaluation...",
    "Court-appointed receiver in Ontario: an issue tracker and release history from a defunct software vendor...",
  ],
  platforms: [
    { label: "Archive holder", icon: "archive" },
    { label: "Adviser", icon: "link" },
    { label: "AI buyer", icon: "spark" },
  ],
  defaultModel: 0,
  models: [
    { label: "North America" },
    { label: "South America" },
    { label: "Europe" },
    { label: "UK and Ireland" },
    { label: "Middle East" },
    { label: "APAC" },
    { label: "Elsewhere", note: "We source worldwide" },
  ],

  featuresTitle: "Broker, not custodian",
  featuresLede:
    "We sell a screened opportunity, not a promise that every old archive is licensable. Authority, provenance and risk screening come before any introduction.",
  features: [
    {
      icon: "lock",
      title: "Metadata only",
      body: "We collect provenance, date ranges, categories, formats, volume bands, languages and rights status. We never receive raw email, source code, customer, employee or financial records.",
    },
    {
      icon: "scale",
      title: "Authority first",
      body: "Closing a company does not make its records ownerless. We establish who controls the archive and who may license it before any buyer sees a profile.",
    },
    {
      icon: "shield",
      title: "Privacy and IP screening",
      body: "U.S. state privacy laws, GDPR, copyright, database rights, trade secrets and third-party confidentiality are screened up front, with specialist counsel brought in for the hard cases.",
    },
    {
      icon: "bars",
      title: "100-point qualification",
      body: "Each opportunity is scored on rights clarity, completeness, historical depth, demand and risk. An unresolved authority or serious privacy issue is an automatic hold.",
    },
    {
      icon: "eye",
      title: "Anonymised matching",
      body: "Qualified archives become anonymised profiles, matched to a buyer's written requirements for domain, period, language and permitted use.",
    },
    {
      icon: "link",
      title: "A direct licence",
      body: "Owner and buyer sign the NDA, exchange approved samples and sign the data licence with each other. Our fee sits in a separate written agreement.",
    },
  ],

  pricingTitle: "Who we work with",
  pricingLede:
    "One transaction, three parties. Fees are success-based, agreed in writing, and disclosed to both sides.",
  plans: [
    {
      name: "Advisers and partners",
      meta: "Introducer terms",
      blurb: "Restructuring advisers, law and accountancy firms, IT asset disposal and data-centre decommissioning.",
      features: [
        "Referral terms agreed in writing",
        "Your client keeps control of the archive",
        "Attribution tracked from first introduction",
        "Conflicts disclosed up front",
      ],
      cta: "Refer a matter",
      role: 1,
    },
    {
      name: "Archive holders",
      meta: "Success fee only",
      blurb: "Liquidators, administrators, receivers, trustees and investors with closed or acquired companies.",
      features: [
        "A structured questionnaire, never uploads",
        "Rights and privacy triage before any introduction",
        "You license directly to the buyer",
        "Commission only on a completed licence",
      ],
      cta: "Submit an archive",
      featured: true,
      badge: "Start here",
      role: 0,
    },
    {
      name: "AI buyers",
      meta: "Sourcing to your criteria",
      blurb: "Foundation-model developers, data and evaluation providers, and domain-specific AI teams.",
      features: [
        "Share written acquisition criteria",
        "Scored, anonymised opportunity profiles",
        "Diligence and samples direct with the owner",
        "SaaS, manufacturing, logistics, telecoms and more",
      ],
      cta: "Share requirements",
      role: 2,
    },
  ],

  nextSteps: [
    "We confirm who holds authority to license the archive.",
    "Rights and privacy screening, on metadata only.",
    "A scored, anonymised profile is matched to qualified buyers.",
    "Owner and buyer sign the NDA and licence directly.",
  ],

  footerNote: "Broker, never custodian.",
  intakeHref: "/intake/",
  legalLinks: [
    { label: "Privacy notice", href: "/privacy/" },
    { label: "Terms of use", href: "/terms/" },
    { label: "Imprint", href: "/imprint/" },
  ],
  disclaimer: `${B} is an intermediary. It does not buy, hold, copy, host or process archive contents, and it does not certify rights. Owners and buyers carry out their own diligence and contract directly. Please do not send files, samples, credentials or personal data through this site.`,

  labels: {
    navFeatures: "Approach",
    navPricing: "Who we serve",
    cta: "Submit an archive",
    composerLabel: "Describe an archive or a data need",
    composerFocused: "Industry, years covered, formats, languages, and who holds authority. Describe it, don't attach it.",
    platformsLabel: "I am",
    modelsLabel: "Jurisdiction",
    send: "Continue",
    hint: "Metadata only. Describe the archive; never attach files or samples.",
    noFiles: "No uploads: we only collect descriptions, never archive contents",
    doneKicker: "Enquiry drafted",
    doneSuffix: "enquiry",
    nextTitle: "What happens next",
    edit: "Edit",
    sendEmail: "Send by email",
    notConnected: "Preview build: sending is not connected yet.",
    kickerFeatures: "Approach",
    kickerPricing: "Who we serve",
    backToTop: "Back to top",
    fullForm: "Full questionnaire",
    scrollCue: "Scroll to our approach",
  },
}
