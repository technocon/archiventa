/*!
 * Based on "Mosaic Prompt Template" by Kedhareswer Naidu (https://kedhar.pages.dev),
 * https://kedhar-components.pages.dev/#mosaic-prompt-template
 * Released under the MIT License. See THIRD_PARTY_NOTICES.md.
 * Adapted for a brokerage landing page: copy and brand moved to props,
 * attachments removed (metadata only), pricing turned into audiences.
 */
"use client"

import * as React from "react"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
// Self-hosted (no request to Google): Cinzel Medium (500), latin subset. SIL OFL 1.1.
import serifFont from "@fontsource/cinzel/files/cinzel-latin-500-normal.woff2?url" // headings stay Medium; the logo wordmark is SemiBold (600) outlines

/*
 * Mosaic Prompt Template: a landing page for an app builder you talk to.
 * One sticky WebGL sky sits behind the whole page and changes with it: a
 * mosaic of soft light tiles behind the composer, a diagonal prism on slate
 * behind the features, and spectral silk waves on plum behind the pricing.
 * Between sections the sky does not fade, it re-tiles, cell by cell, from
 * the bottom up.
 *
 * The headlines are set in a pixel face drawn in code (every pixel is an
 * SVG square), so nothing is downloaded: the pixels fly in and assemble on
 * load, step aside from the pointer, and scatter glyph by glyph as you
 * scroll away. The composer works: a typing placeholder, platform chips, a
 * model menu, attachments and a send button that morphs the card into a
 * build log and then into a preview of the app it "made". Nothing is
 * generated; `onSubmit` hands you the prompt.
 */

export type MosaicIcon =
  | "spark" | "eye" | "code" | "chat" | "phone" | "rocket" | "window" | "bars" | "game" | "bolt"
  | "lock" | "scale" | "shield" | "link" | "archive" | "globe" | "handshake"

export type MosaicFeature = {
  icon: MosaicIcon
  title: string
  body: string
}

/** A card in the second section (the template's pricing section, used here for audiences). */
export type MosaicPlan = {
  name: string
  /** A short line where the template showed a price, e.g. "Success fee only". */
  meta?: string
  blurb: string
  features: string[]
  cta: string
  featured?: boolean
  badge?: string
  /** Index into `platforms` to preselect when this card's button is pressed. */
  role?: number
}

export type MosaicPlatform = {
  label: string
  icon: MosaicIcon
}

export type MosaicOption = {
  label: string
  note?: string
}

export type MosaicAccent = "ice" | "ember" | "lime"

export type MosaicSubmit = {
  prompt: string
  platform: string
  model: string
}

export type MosaicLabels = {
  navFeatures: string
  navPricing: string
  cta: string
  composerLabel: string
  composerFocused: string
  platformsLabel: string
  modelsLabel: string
  send: string
  hint: string
  noFiles: string
  doneKicker: string
  doneSuffix: string
  nextTitle: string
  edit: string
  sendEmail: string
  notConnected: string
  kickerFeatures: string
  kickerPricing: string
  backToTop: string
  /** Link from the drafted enquiry to the full questionnaire. */
  fullForm?: string
  scrollCue: string
}

export interface MosaicPromptTemplateProps {
  /** Wordmark next to the mark, and the big pixel word in the footer. */
  brand: string
  /** Logo image for the header (light artwork for the dark page). Replaces the generated mark and wordmark. */
  logoSrc?: string
  /** Small icon beside the footer note. Replaces the generated mark. */
  iconSrc?: string
  /** The hero headline, one entry per line, drawn in the pixel face. */
  headline: string[]
  /** A plain-text line under the headline. */
  subhead?: string
  /** Example enquiries the placeholder types out, one after another. */
  prompts: string[]
  platforms: MosaicPlatform[]
  models: MosaicOption[]
  /** Index into `models` selected when the page loads. */
  defaultModel?: number
  features: MosaicFeature[]
  featuresTitle: string
  featuresLede: string
  plans: MosaicPlan[]
  pricingTitle: string
  pricingLede: string
  /** Shown after an enquiry is drafted. */
  nextSteps: string[]
  footerNote: string
  /** Small print under the footer row. */
  disclaimer?: string
  /** Full questionnaire page. When set, the header and plan buttons go there (with ?role=holder|adviser|buyer). */
  intakeHref?: string
  /** Plain links under the small print (privacy, terms, imprint). */
  legalLinks?: { label: string; href: string }[]
  /** Where "Send by email" goes. Empty means the form is a preview only. */
  contactEmail?: string
  labels: MosaicLabels
  /** `ice` (the reference), `ember` or `lime`: the send button, highlights and a touch of the sky. */
  accent?: MosaicAccent
  /** Height of one screen of the page. Must be a definite length. */
  height?: string
  /** Called when an enquiry is drafted. */
  onSubmit?: (submission: MosaicSubmit) => void
  className?: string
}

const ACCENTS = {
  ice: { a1: "#e8f6ff", a2: "#a9dcff", a3: "#5fb2f2", glow: "rgba(95,178,242,.42)", ink: "#06233a", gl: [0.55, 0.78, 1.0] },
  ember: { a1: "#fcc8a6", a2: "#f49d70", a3: "#e07a45", glow: "rgba(224,122,69,.42)", ink: "#3a1606", gl: [1.0, 0.62, 0.4] },
  lime: { a1: "#efffc4", a2: "#c4f26a", a3: "#8fcf2e", glow: "rgba(143,207,46,.38)", ink: "#1c2a05", gl: [0.72, 0.95, 0.38] },
}

/* ------------------------------------------------------------------ */
/* Pixel face                                                          */
/* ------------------------------------------------------------------ */

// #region pixel-font
/** Rows top to bottom, `#` lit. Capitals are 7 rows; lowercase descends into row 8. */
const GLYPHS: { [ch: string]: string } = {
  A: ".###./#...#/#...#/#####/#...#/#...#/#...#",
  B: "####./#...#/#...#/####./#...#/#...#/####.",
  C: ".###./#...#/#..../#..../#..../#...#/.###.",
  D: "####./#...#/#...#/#...#/#...#/#...#/####.",
  E: "#####/#..../#..../####./#..../#..../#####",
  F: "#####/#..../#..../####./#..../#..../#....",
  G: ".###./#...#/#..../#.###/#...#/#...#/.####",
  H: "#...#/#...#/#...#/#####/#...#/#...#/#...#",
  I: "###/.#./.#./.#./.#./.#./###",
  J: "..###/...#./...#./...#./...#./#..#./.##..",
  K: "#...#/#..#./#.#../##.../#.#../#..#./#...#",
  L: "#..../#..../#..../#..../#..../#..../#####",
  M: "#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#",
  N: "#...#/##..#/#.#.#/#..##/#...#/#...#/#...#",
  O: ".###./#...#/#...#/#...#/#...#/#...#/.###.",
  P: "####./#...#/#...#/####./#..../#..../#....",
  Q: ".###./#...#/#...#/#...#/#.#.#/#..#./.##.#",
  R: "####./#...#/#...#/####./#.#../#..#./#...#",
  S: ".####/#..../#..../.###./....#/....#/####.",
  T: "#####/..#../..#../..#../..#../..#../..#..",
  U: "#...#/#...#/#...#/#...#/#...#/#...#/.###.",
  V: "#...#/#...#/#...#/#...#/#...#/.#.#./..#..",
  W: "#...#/#...#/#...#/#.#.#/#.#.#/#.#.#/.#.#.",
  X: "#...#/#...#/.#.#./..#../.#.#./#...#/#...#",
  Y: "#...#/#...#/.#.#./..#../..#../..#../..#..",
  Z: "#####/....#/...#./..#../.#.../#..../#####",
  a: "...../...../.###./....#/.####/#...#/.####",
  b: "#..../#..../####./#...#/#...#/#...#/####.",
  c: "..../..../.###/#.../#.../#.../.###",
  d: "....#/....#/.####/#...#/#...#/#...#/.####",
  e: "...../...../.###./#...#/#####/#..../.###.",
  f: ".##/#../###/#../#../#../#..",
  g: "...../...../.####/#...#/#...#/.####/....#/.###.",
  h: "#..../#..../####./#...#/#...#/#...#/#...#",
  i: "#/./#/#/#/#/#",
  j: "..#/.../..#/..#/..#/..#/..#/##.",
  k: "#.../#.../#..#/#.#./##../#.#./#..#",
  l: "#./#./#./#./#./#./.#",
  m: "...../...../##.#./#.#.#/#.#.#/#...#/#...#",
  n: "...../...../####./#...#/#...#/#...#/#...#",
  o: "...../...../.###./#...#/#...#/#...#/.###.",
  p: "...../...../####./#...#/#...#/####./#..../#....",
  q: "...../...../.####/#...#/#...#/.####/....#/....#",
  r: "..../..../#.##/##../#.../#.../#...",
  s: "...../...../.####/#..../.###./....#/####.",
  t: ".#../.#../####/.#../.#../.#../..##",
  u: "...../...../#...#/#...#/#...#/#...#/.####",
  v: "...../...../#...#/#...#/#...#/.#.#./..#..",
  w: "...../...../#...#/#...#/#.#.#/#.#.#/.#.#.",
  x: "...../...../#...#/.#.#./..#../.#.#./#...#",
  y: "...../...../#...#/#...#/#...#/.####/....#/.###.",
  z: "...../...../#####/...#./..#../.#.../#####",
  "0": ".###./#...#/#..##/#.#.#/##..#/#...#/.###.",
  "1": "..#../.##../..#../..#../..#../..#../.###.",
  "2": ".###./#...#/....#/...#./..#../.#.../#####",
  "3": "####./....#/....#/.###./....#/....#/####.",
  "4": "...#./..##./.#.#./#..#./#####/...#./...#.",
  "5": "#####/#..../####./....#/....#/#...#/.###.",
  "6": ".###./#..../#..../####./#...#/#...#/.###.",
  "7": "#####/....#/...#./..#../.#.../.#.../.#...",
  "8": ".###./#...#/#...#/.###./#...#/#...#/.###.",
  "9": ".###./#...#/#...#/.####/....#/....#/.###.",
  ".": "././././././#",
  ",": "././././././#/#",
  "'": "#/#/././././.",
  "!": "#/#/#/#/#/./#",
  "?": ".###./#...#/....#/...#./..#../...../..#..",
  "-": ".../.../.../###/.../.../...",
  ":": "././#/././././#",
  "/": "....#/...#./...#./..#../.#.../.#.../#....",
  "&": ".##../#..#./#.#../.#.../#.#.#/#..#./.##.#",
  "$": "..#../.####/#.#../.###./..#.#/####./..#..",
  "+": "...../..#../..#../#####/..#../..#../.....",
  "%": "##..#/##.#./...#./..#../.#.../.#.##/#..##",
}

export type PixelGlyph = { x: number; w: number; cells: number[][] }

/** Lays a line of text out on the pixel grid: one cell per lit pixel, one blank column between glyphs, 3 columns for a space. Characters without a glyph fall back to their capital, then to a space. */
export function layoutPixels(text: string) {
  const glyphs: PixelGlyph[] = []
  let x = 0
  for (const ch of text) {
    const g = GLYPHS[ch] || GLYPHS[ch.toUpperCase()]
    if (!g) {
      x += 3
      continue
    }
    const rows = g.split("/")
    const w = Math.max(...rows.map((r) => r.length))
    const cells: number[][] = []
    rows.forEach((r, y) => {
      for (let i = 0; i < r.length; i++) if (r[i] === "#") cells.push([x + i, y])
    })
    glyphs.push({ x, w, cells })
    x += w + 1
  }
  return { width: Math.max(1, x - 1), height: 8, glyphs }
}
// #endregion pixel-font

const ICONS: { [k: string]: string } = {
  spark: "...#.../...#.../..###../#######/..###../...#.../...#...",
  eye: "......./..###../.#...#./#..#..#/.#...#./..###../.......",
  code: ".##.##./.#...#./#.....#/#.....#/#.....#/.#...#./.##.##.",
  chat: "#######/#.....#/#.#.#.#/#.....#/#######/.##..../.#.....",
  phone: ".#####./.#...#./.#...#./.#...#./.#####./.##.##./.#####.",
  rocket: "...#.../..###../..#.#../..###../.#####./#.###.#/..#.#..",
  window: "#######/#.#.#.#/#######/#.....#/#.....#/#.....#/#######",
  bars: "......#/....#.#/....#.#/..#.#.#/..#.#.#/#.#.#.#/#######",
  game: "...#.../...#.../..###../.#####./#######/#.#.#.#/#######",
  bolt: "....##./...##../..##.../.######/...##../..##.../.##....",
  check: "......./......#/.....#./#...#../.#.#.../..#..../.......",
  arrow: "...#.../..###../.#.#.#./#..#..#/...#.../...#.../...#...",
  down: "...#.../...#.../...#.../#..#..#/.#.#.#./..###../...#...",
  lock: "..###../.#...#./.#...#./#######/###.###/###.###/#######",
  scale: "...#.../#######/#..#..#/#..#..#/##.#.##/...#.../.#####.",
  shield: "#######/#.....#/#..#..#/#.###.#/.#.#.#./..#.#../...#...",
  link: "......./.##.##./#..#..#/#.#.#.#/#..#..#/.##.##./.......",
  archive: "#######/#.....#/#######/.#...#./.#.#.#./.#...#./.#####.",
  globe: "..###../.#.#.#./#..#..#/#######/#..#..#/.#.#.#./..###..",
  handshake: "......./##...##/#.#.#.#/#..#..#/.#...#./..#.#../...#...",
}


/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const useIsoLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

function useReducedMotion() {
  const [reduced, setReduced] = React.useState(false)
  useIsoLayoutEffect(() => {
    if (typeof matchMedia !== "function") return
    const mq = matchMedia("(prefers-reduced-motion: reduce)")
    const on = () => setReduced(mq.matches)
    on()
    mq.addEventListener("change", on)
    return () => mq.removeEventListener("change", on)
  }, [])
  return reduced
}

function findScroller(el: HTMLElement): HTMLElement | Window {
  let p = el.parentElement
  while (p && p !== document.body && p !== document.documentElement) {
    const s = getComputedStyle(p)
    if (/(auto|scroll|overlay)/.test(s.overflowY) && p.scrollHeight > p.clientHeight + 1) return p
    p = p.parentElement
  }
  return window
}

function scrollToEl(scroller: HTMLElement | Window, el: HTMLElement, smooth: boolean) {
  const behavior = smooth ? "smooth" : "auto"
  if (scroller === window) {
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior })
  } else {
    const s = scroller as HTMLElement
    s.scrollTo({ top: el.getBoundingClientRect().top - s.getBoundingClientRect().top + s.scrollTop, behavior })
  }
}


/* ------------------------------------------------------------------ */
/* Shader                                                              */
/* ------------------------------------------------------------------ */

const VERT = "attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.0,1.0);}"

const FRAG = `precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uMix;
uniform vec2 uPtr;
uniform float uPtrOn;
uniform vec3 uAccent;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){ float v = 0.0; float a = 0.5; for (int i = 0; i < 4; i++){ v += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; } return v; }
vec3 spectrum(float x){ return 0.5 + 0.5 * cos(6.28318 * (x + vec3(0.0, 0.33, 0.67))); }

/* Home: a mosaic of soft light, quantised into rounded tiles. */
vec3 mosaic(vec2 frag){
  float cell = max(uRes.y / 30.0, 9.0);
  vec2 id = floor(frag / cell);
  vec2 f = fract(frag / cell);
  vec2 p = (id + 0.5) * cell / uRes.y;
  float ax = uRes.x / uRes.y;
  float t = uTime * 0.07;
  vec2 l1 = vec2(ax * 0.5 + 0.38 * sin(t * 2.1), 0.56 + 0.14 * cos(t * 1.7));
  vec2 l2 = vec2(ax * 0.5 - 0.55 * cos(t * 1.3), 0.2 + 0.1 * sin(t * 2.3));
  vec2 l3 = vec2(ax * 0.5 + 0.62 * cos(t * 0.9 + 2.0), 0.86 + 0.08 * sin(t * 1.1));
  float L = 0.62 * exp(-2.6 * dot(p - l1, p - l1)) + 0.42 * exp(-3.8 * dot(p - l2, p - l2)) + 0.3 * exp(-5.0 * dot(p - l3, p - l3));
  L += uPtrOn * 0.5 * exp(-14.0 * dot(p - uPtr, p - uPtr));
  float n = fbm(p * 3.0 + vec2(t * 1.6, -t * 1.1));
  L *= 0.45 + n;
  float h = hash(id);
  L *= 0.8 + 0.28 * sin(uTime * (0.5 + h * 1.4) + h * 40.0);
  L = clamp(L, 0.0, 1.0);
  L = floor(L * 8.0 + h * 0.6) / 8.0;
  vec2 q = abs(f - 0.5);
  float tile = smoothstep(0.47, 0.41, max(q.x, q.y));
  vec3 cool = vec3(0.60, 0.70, 0.86);
  vec3 warm = vec3(0.96, 0.88, 0.78);
  vec3 col = mix(cool, warm, smoothstep(0.25, 0.75, n)) * L * 0.6;
  col = mix(col, uAccent * L * 0.75, 0.2 * L);
  col *= tile * (0.82 + 0.36 * f.y);
  return col + vec3(0.010, 0.010, 0.014);
}

/* Features: diagonal prismatic facets on slate blue. */
vec3 prism(vec2 frag){
  vec2 p = frag / uRes.y;
  float t = uTime * 0.05;
  vec3 col = mix(vec3(0.06, 0.08, 0.13), vec3(0.17, 0.22, 0.31), smoothstep(-0.2, 1.3, p.y + p.x * 0.15));
  float d = dot(p, normalize(vec2(1.0, -0.58)));
  float warp = fbm(vec2(d * 1.2 - t, p.y * 0.8 + t)) * 0.7;
  float bands = d * 2.6 + warp - t * 1.6;
  float s = fract(bands);
  float facet = smoothstep(0.0, 0.03, s) * (1.0 - smoothstep(0.03, 0.6, s));
  vec3 spec = spectrum(bands * 0.31 + p.y * 0.25 + t * 0.5);
  float beam = exp(-pow((d - (0.55 + 0.35 * sin(t * 2.0))) * 2.4, 2.0));
  col += spec * facet * (0.09 + 0.3 * beam);
  col += spec * beam * 0.06;
  float glint = pow(max(0.0, 1.0 - abs(s - 0.02) * 30.0), 3.0) * beam;
  col += vec3(0.9, 0.95, 1.0) * glint * 0.22;
  col += uAccent * 0.03;
  return col;
}

/* Pricing: flowing spectral silk on muted plum. */
vec3 waves(vec2 frag){
  vec2 p = frag / uRes.y;
  float t = uTime * 0.11;
  vec3 col = mix(vec3(0.07, 0.04, 0.08), vec3(0.20, 0.11, 0.19), smoothstep(0.0, 1.1, p.y));
  for (int i = 0; i < 5; i++){
    float fi = float(i);
    float y = 0.52 + (fi - 2.0) * 0.055
      + 0.16 * sin(p.x * (1.5 + fi * 0.3) + t * (1.0 + fi * 0.22) + fi * 1.7)
      + 0.05 * sin(p.x * 3.7 - t * 1.4 + fi * 2.3);
    float dist = abs(p.y - y);
    vec3 c = spectrum(fi * 0.16 + p.x * 0.12 - t * 0.25);
    col += c * (exp(-dist * 42.0) * 0.28 + exp(-dist * 7.0) * 0.05);
  }
  col *= 0.88 + 0.24 * fbm(p * 2.2 + t);
  return col;
}

void main(){
  vec2 frag = gl_FragCoord.xy;
  float m = clamp(uMix, 0.0, 2.0);
  vec3 a; vec3 b = vec3(0.0); float k;
  if (m < 1.0) { k = m; a = mosaic(frag); if (k > 0.001) b = prism(frag); }
  else { k = m - 1.0; a = prism(frag); if (k > 0.001) b = waves(frag); }
  float cell = max(uRes.y / 30.0, 9.0);
  float thr = hash(floor(frag / cell) + 7.0) * 0.65 + (frag.y / uRes.y) * 0.35;
  float w = smoothstep(thr - 0.06, thr + 0.06, k * 1.12 - 0.06);
  vec3 col = mix(a, b, w);
  vec2 uv = frag / uRes;
  float vig = smoothstep(1.25, 0.25, length((uv - 0.5) * vec2(1.0, 1.15)));
  col *= 0.55 + 0.45 * vig;
  col += (hash(frag + fract(uTime)) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}`

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */

function PixelText({ text, className, maxWidth }: { text: string; className?: string; maxWidth?: number }) {
  const lay = React.useMemo(() => layoutPixels(text), [text])
  const vw = lay.width + 1
  const vh = lay.height + 1
  return (
    <svg
      className={"mpt-ptext" + (className ? " " + className : "")}
      viewBox={"-0.5 -0.5 " + vw + " " + vh}
      aria-hidden="true"
      focusable="false"
      style={{ ["--w" as string]: vw, ["--wmax" as string]: maxWidth || vw, aspectRatio: vw + " / " + vh } as React.CSSProperties}
    >
      {lay.glyphs.map((g, gi) => (
        <g key={gi} className="mpt-glyph">
          {g.cells.map(([x, y], i) => (
            <rect key={i} className="mpt-px" x={x + 0.06} y={y + 0.06} width={0.88} height={0.88} rx={0.16} data-x={x + 0.06} data-y={y + 0.06} />
          ))}
        </g>
      ))}
    </svg>
  )
}

/** A headline line in the serif face, one span per letter so each can fly in, scatter and step aside. */
function SerifLine({ text, className }: { text: string; className?: string }) {
  const words = text.split(" ")
  return (
    <span className={"mpt-serif-line" + (className ? " " + className : "")} aria-hidden="true">
      {words.map((w, wi) => (
        <React.Fragment key={wi}>
          {wi > 0 && " "}
          <span className="mpt-word">
            {Array.from(w).map((ch, i) => (
              <span key={i} className="mpt-ch">
                <span className="mpt-chi">{ch}</span>
              </span>
            ))}
          </span>
        </React.Fragment>
      ))}
    </span>
  )
}

function PixelIcon({ name, className }: { name: string; className?: string }) {
  const rows = (ICONS[name] || ICONS.spark).split("/")
  const cells: number[][] = []
  rows.forEach((r, y) => {
    for (let x = 0; x < r.length; x++) if (r[x] === "#") cells.push([x, y])
  })
  return (
    <svg className={"mpt-picon" + (className ? " " + className : "")} viewBox="0 0 7 7" aria-hidden="true" focusable="false">
      {cells.map(([x, y], i) => (
        <rect key={i} x={x + 0.08} y={y + 0.08} width={0.84} height={0.84} rx={0.12} />
      ))}
    </svg>
  )
}

/** The mark: the brand's first letter in the pixel face, on a light tile. Follows the brand name. */
function BrandMark({ letter, className }: { letter: string; className?: string }) {
  const lay = React.useMemo(() => layoutPixels(letter.charAt(0).toUpperCase() || "T"), [letter])
  const g = lay.glyphs[0]
  const ox = g ? (11 - g.w) / 2 : 3
  return (
    <svg className={className} viewBox="0 0 11 11" aria-hidden="true" focusable="false">
      <rect width="11" height="11" rx="2.9" fill="#f4f4f5" />
      {g?.cells.map(([x, y], i) => (
        <rect key={i} x={x - g.x + ox + 0.05} y={y + 2.05} width={0.9} height={0.9} rx={0.15} fill="#0b0b0d" />
      ))}
    </svg>
  )
}


/* ------------------------------------------------------------------ */
/* Template                                                            */
/* ------------------------------------------------------------------ */

export default function MosaicPromptTemplate({
  brand,
  logoSrc,
  iconSrc,
  headline,
  subhead,
  prompts,
  platforms,
  models,
  defaultModel = 0,
  features,
  featuresTitle,
  featuresLede,
  plans,
  pricingTitle,
  pricingLede,
  nextSteps,
  footerNote,
  disclaimer,
  legalLinks,
  intakeHref,
  contactEmail,
  labels: L,
  accent = "ice",
  height = "100svh",
  onSubmit,
  className,
}: MosaicPromptTemplateProps) {
  const reduced = useReducedMotion()
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const tone = ACCENTS[accent] || ACCENTS.ice

  const rootRef = React.useRef(null as HTMLDivElement | null)
  const skyRef = React.useRef(null as HTMLDivElement | null)
  const headerRef = React.useRef(null as HTMLElement | null)
  const heroRef = React.useRef(null as HTMLElement | null)
  const featuresRef = React.useRef(null as HTMLElement | null)
  const pricingRef = React.useRef(null as HTMLElement | null)
  const cardRef = React.useRef(null as HTMLFormElement | null)
  const inputRef = React.useRef(null as HTMLTextAreaElement | null)
  const modelBtnRef = React.useRef(null as HTMLButtonElement | null)
  const menuRef = React.useRef(null as HTMLDivElement | null)
  const linksRef = React.useRef(null as HTMLDivElement | null)
  const pillRef = React.useRef(null as HTMLSpanElement | null)
  const scrollerRef = React.useRef(null as HTMLElement | Window | null)
  const sheetRef = React.useRef(null as HTMLDivElement | null)
  const mixRef = React.useRef({ a: 0, b: 0, ptr: [0.5, 0.5], ptrOn: 0, dirty: true })
  const prevHeight = React.useRef(0)

  const [prompt, setPrompt] = React.useState("")
  const [platform, setPlatform] = React.useState(0)
  const [model, setModel] = React.useState(defaultModel)
  const [menuOpen, setMenuOpen] = React.useState(false)
  const [phase, setPhase] = React.useState("idle" as "idle" | "done")
  const [sent, setSent] = React.useState({ role: "", region: "", prompt: "" })
  const [typed, setTyped] = React.useState("")
  const [focused, setFocused] = React.useState(false)
  const [nudge, setNudge] = React.useState(false)
  const [active, setActive] = React.useState("home" as "home" | "features" | "pricing")
  const [sheet, setSheet] = React.useState(false)


  /* ---------- navigation ---------- */

  const go = React.useCallback(
    (where: "home" | "features" | "pricing", focus?: boolean) => {
      setSheet(false)
      const el = where === "home" ? rootRef.current : where === "features" ? featuresRef.current : pricingRef.current
      if (!el) return
      scrollToEl(scrollerRef.current || window, el, !reduced)
      if (focus) window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), reduced ? 0 : 650)
    },
    [reduced],
  )

  const INTAKE_ROLES = ["holder", "adviser", "buyer"]
  const intakeUrl = (role?: number) => (intakeHref ? intakeHref + "?role=" + (INTAKE_ROLES[role ?? 0] || "holder") : "")
  const getStarted = () => {
    if (intakeHref) window.location.href = intakeUrl(0)
    else go("home", true)
  }

  /* ---------- composer ---------- */

  const submit = (e?: { preventDefault: () => void }) => {
    if (e) e.preventDefault()
    const text = prompt.trim()
    if (!text) {
      setNudge(true)
      window.setTimeout(() => setNudge(false), 500)
      inputRef.current?.focus()
      return
    }
    const role = platforms[platform]?.label || ""
    const region = models[model]?.label || ""
    onSubmit?.({ prompt: text, platform: role, model: region })
    // Carry the text into the full questionnaire. It travels in the URL fragment, which the
    // browser never sends to a server or puts in a Referer header; intake.js reads and clears it.
    if (intakeHref) {
      window.location.href = intakeUrl(platform) + "#prefill=" + encodeURIComponent(text.slice(0, 1500))
      return
    }
    if (cardRef.current) prevHeight.current = cardRef.current.offsetHeight
    setSent({ role, region, prompt: text })
    setPhase("done")
  }

  const reset = (keep: boolean) => {
    if (cardRef.current) prevHeight.current = cardRef.current.offsetHeight
    if (!keep) setPrompt("")
    setPhase("idle")
    window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 30)
  }

  const mailto = contactEmail
    ? "mailto:" +
      contactEmail +
      "?subject=" +
      encodeURIComponent(brand + " enquiry: " + sent.role + (sent.region ? " (" + sent.region + ")" : "")) +
      "&body=" +
      encodeURIComponent("Role: " + sent.role + "\nJurisdiction: " + sent.region + "\n\n" + sent.prompt + "\n")
    : ""

  // the card morphs between its three bodies instead of jumping
  useIsoLayoutEffect(() => {
    const card = cardRef.current
    if (!card || !prevHeight.current) return
    const from = prevHeight.current
    prevHeight.current = 0
    if (reduced) return
    const kids = card.querySelectorAll(".mpt-enter")
    const tw = gsap.fromTo(card, { height: from }, { height: card.offsetHeight, duration: 0.6, ease: "expo.out", clearProps: "height" })
    const tk = gsap.fromTo(kids, { opacity: 0, y: 12, filter: "blur(6px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.55, stagger: 0.05, ease: "power3.out", clearProps: "filter,transform" })
    return () => {
      tw.kill()
      tk.kill()
    }
  }, [phase, reduced])

  // the placeholder types the example prompts out
  React.useEffect(() => {
    if (!prompts.length) return
    if (reduced) {
      setTyped(prompts[0])
      return
    }
    let i = 0
    let n = 0
    let back = false
    let id = 0
    const tick = () => {
      const full = prompts[i % prompts.length]
      if (!back) {
        n++
        setTyped(full.slice(0, n))
        if (n >= full.length) {
          back = true
          id = window.setTimeout(tick, 2200)
          return
        }
        id = window.setTimeout(tick, 26 + Math.random() * 40)
      } else {
        n = Math.max(0, n - 3)
        setTyped(full.slice(0, n))
        if (n === 0) {
          back = false
          i++
          id = window.setTimeout(tick, 380)
          return
        }
        id = window.setTimeout(tick, 14)
      }
    }
    id = window.setTimeout(tick, 900)
    return () => window.clearTimeout(id)
  }, [prompts, reduced])

  // model menu closes on outside press and Escape
  React.useEffect(() => {
    if (!menuOpen) return
    const first = menuRef.current?.querySelector("[role=menuitemradio]") as HTMLElement | null
    first?.focus()
    const down = (e: PointerEvent) => {
      if (menuRef.current?.contains(e.target as Node) || modelBtnRef.current?.contains(e.target as Node)) return
      setMenuOpen(false)
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false)
        modelBtnRef.current?.focus()
      }
    }
    document.addEventListener("pointerdown", down)
    document.addEventListener("keydown", key)
    return () => {
      document.removeEventListener("pointerdown", down)
      document.removeEventListener("keydown", key)
    }
  }, [menuOpen])

  const menuKeys = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return
    e.preventDefault()
    const items = Array.from(menuRef.current?.querySelectorAll("[role=menuitemradio]") || []) as HTMLElement[]
    const at = items.indexOf(document.activeElement as HTMLElement)
    items[(at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus()
  }

  // the glass sheen follows the pointer
  const sheen = (e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    el.style.setProperty("--mx", ((e.clientX - r.left) / r.width) * 100 + "%")
    el.style.setProperty("--my", ((e.clientY - r.top) / r.height) * 100 + "%")
  }

  const tilt = (e: React.PointerEvent<HTMLElement>) => {
    sheen(e)
    if (reduced || e.pointerType !== "mouse") return
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    gsap.to(el, { rotateY: x * 7, rotateX: -y * 7, transformPerspective: 900, duration: 0.5, ease: "power3.out", overwrite: "auto" })
  }
  const untilt = (e: React.PointerEvent<HTMLElement>) => {
    gsap.to(e.currentTarget, { rotateY: 0, rotateX: 0, duration: 0.7, ease: "elastic.out(1,0.6)", overwrite: "auto" })
  }

  // the closed menu sheet is out of the tab order
  React.useEffect(() => {
    const el = sheetRef.current
    if (!el) return
    if (sheet) el.removeAttribute("inert")
    else el.setAttribute("inert", "")
  }, [sheet])

  /* ---------- the sky ---------- */

  React.useEffect(() => {
    const sky = skyRef.current
    const root = rootRef.current
    if (!sky || !root) return
    // a fresh canvas per mount: a context lost on unmount is never handed back
    const canvas = document.createElement("canvas")
    canvas.className = "mpt-canvas"
    sky.prepend(canvas)
    const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false, powerPreference: "low-power" })
    if (!gl) {
      root.dataset.sky = "fallback"
      canvas.remove()
      return
    }
    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)
      if (!sh) return null
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh)
        return null
      }
      return sh
    }
    const vs = compile(gl.VERTEX_SHADER, VERT)
    const fs = compile(gl.FRAGMENT_SHADER, FRAG)
    const prog = gl.createProgram()
    if (!vs || !fs || !prog) {
      root.dataset.sky = "fallback"
      canvas.remove()
      return
    }
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      root.dataset.sky = "fallback"
      canvas.remove()
      return
    }
    gl.useProgram(prog)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, "aPos")
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const U = {
      res: gl.getUniformLocation(prog, "uRes"),
      time: gl.getUniformLocation(prog, "uTime"),
      mix: gl.getUniformLocation(prog, "uMix"),
      ptr: gl.getUniformLocation(prog, "uPtr"),
      ptrOn: gl.getUniformLocation(prog, "uPtrOn"),
      accent: gl.getUniformLocation(prog, "uAccent"),
    }
    gl.uniform3f(U.accent, tone.gl[0], tone.gl[1], tone.gl[2])
    root.dataset.sky = "webgl"

    const state = mixRef.current
    let w = 0
    let h = 0
    const size = () => {
      const r = sky.getBoundingClientRect()
      const scale = Math.min(window.devicePixelRatio || 1, 1.5) * 0.75
      w = Math.max(1, Math.round(r.width * scale))
      h = Math.max(1, Math.round(r.height * scale))
      canvas.width = w
      canvas.height = h
      gl.viewport(0, 0, w, h)
      state.dirty = true
    }
    size()
    const ro = new ResizeObserver(size)
    ro.observe(sky)

    let visible = true
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
    })
    io.observe(root)

    const t0 = performance.now()
    let raf = 0
    let ptrOn = 0
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (!visible) return
      if (reduced && !state.dirty) return
      state.dirty = false
      ptrOn += (state.ptrOn - ptrOn) * 0.08
      gl.uniform2f(U.res, w, h)
      gl.uniform1f(U.time, reduced ? 12.0 : (now - t0) / 1000)
      gl.uniform1f(U.mix, state.a + state.b)
      gl.uniform2f(U.ptr, state.ptr[0], state.ptr[1])
      gl.uniform1f(U.ptrOn, reduced ? 0 : ptrOn)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    raf = requestAnimationFrame(frame)

    const move = (e: PointerEvent) => {
      const r = sky.getBoundingClientRect()
      state.ptr = [(e.clientX - r.left) / r.height, (r.bottom - e.clientY) / r.height]
      state.ptrOn = 1
    }
    const leave = () => {
      state.ptrOn = 0
    }
    root.addEventListener("pointermove", move)
    root.addEventListener("pointerleave", leave)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      root.removeEventListener("pointermove", move)
      root.removeEventListener("pointerleave", leave)
      gl.deleteBuffer(buf)
      gl.deleteProgram(prog)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
      gl.getExtension("WEBGL_lose_context")?.loseContext()
      canvas.remove()
    }
  }, [reduced, tone])

  /* ---------- choreography ---------- */

  useIsoLayoutEffect(() => {
    const root = rootRef.current
    const hero = heroRef.current
    const featuresEl = featuresRef.current
    const pricingEl = pricingRef.current
    if (!root || !hero || !featuresEl || !pricingEl) return
    gsap.registerPlugin(ScrollTrigger)
    const scroller = findScroller(root)
    scrollerRef.current = scroller
    const R = reduced
    const state = mixRef.current

    const ctx = gsap.context((self) => {
      const q = gsap.utils.selector(root)

      // the sky re-tiles into the next section's shader as it arrives
      ScrollTrigger.create({
        trigger: featuresEl,
        scroller,
        start: "top 85%",
        end: "top 20%",
        scrub: R ? false : 0.6,
        onUpdate: (st) => {
          state.a = st.progress
          state.dirty = true
        },
      })
      ScrollTrigger.create({
        trigger: pricingEl,
        scroller,
        start: "top 85%",
        end: "top 20%",
        scrub: R ? false : 0.6,
        onUpdate: (st) => {
          state.b = st.progress
          state.dirty = true
        },
      })

      // the header gains its glass once the page moves
      ScrollTrigger.create({
        trigger: root,
        scroller,
        start: "top+=12 top",
        end: "bottom top",
        toggleClass: { targets: headerRef.current as Element, className: "is-scrolled" },
      })

      // the nav knows where you are
      const mark = (name: "home" | "features" | "pricing", el: Element) =>
        ScrollTrigger.create({
          trigger: el,
          scroller,
          start: "top 55%",
          end: "bottom 55%",
          onToggle: (st) => {
            if (st.isActive) setActive(name)
          },
        })
      mark("home", hero)
      mark("features", featuresEl)
      mark("pricing", pricingEl)

      const heroChars = q(".mpt-hero .mpt-ch") as Element[]
      const heroInner = q(".mpt-hero .mpt-chi") as HTMLElement[]

      if (!R) {
        // intro: the letters drift in from everywhere, out of focus, and settle into the headline
        const intro = gsap.timeline({ defaults: { ease: "expo.out" } })
        intro
          .fromTo(
            heroChars,
            {
              x: () => gsap.utils.random(-160, 160),
              y: () => gsap.utils.random(-90, 90),
              rotation: () => gsap.utils.random(-40, 40),
              scale: () => gsap.utils.random(0.3, 1.8),
              opacity: 0,
              filter: "blur(14px)",
              transformOrigin: "50% 60%",
            },
            { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1, filter: "blur(0px)", duration: 1.6, stagger: { amount: 0.7, from: "random" }, clearProps: "filter" },
          )
          .fromTo(
            q(".mpt-composer"),
            { y: 40, opacity: 0, scale: 0.96, filter: "blur(10px)" },
            { y: 0, opacity: 1, scale: 1, filter: "blur(0px)", duration: 1.1, clearProps: "filter,transform" },
            0.55,
          )
          .fromTo(q(".mpt-sub, .mpt-hint, .mpt-cue .mpt-picon"), { opacity: 0 }, { opacity: 1, duration: 0.9, stagger: 0.12 }, 0.8)
          .fromTo(q(".mpt-brand, .mpt-bar > .mpt-cta, .mpt-burger"), { opacity: 0, y: -14 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.06, clearProps: "transform" }, 0.2)
          .fromTo(q(".mpt-links"), { opacity: 0 }, { opacity: 1, duration: 0.8 }, 0.3)

        // leaving the hero: glyphs scatter upward one by one, the composer sinks back
        const out = gsap.timeline({
          scrollTrigger: { trigger: hero, scroller, start: "top top", end: "bottom top", scrub: 0.8 },
        })
        out
          .to(heroChars, {
            y: () => gsap.utils.random(-120, -40),
            x: () => gsap.utils.random(-30, 30),
            rotation: () => gsap.utils.random(-30, 30),
            opacity: 0,
            transformOrigin: "50% 50%",
            stagger: { amount: 0.5, from: "random" },
            ease: "power2.in",
          })
          .to(q(".mpt-composer-wrap"), { y: -80, scale: 0.92, opacity: 0, ease: "power2.in" }, 0.15)
          .to(q(".mpt-sub"), { y: -30, opacity: 0, ease: "power2.in" }, 0.05)
          .to(q(".mpt-cue"), { opacity: 0, y: 20 }, 0)

        // a letter or two catches the accent now and then
        const shimmer = () => {
          const lit = gsap.utils.shuffle(heroInner.slice()).slice(0, 2)
          lit.forEach((el, i) => {
            gsap.delayedCall(i * 0.09, () => el.classList.add("is-lit"))
            gsap.delayedCall(1.1 + i * 0.09, () => el.classList.remove("is-lit"))
          })
          gsap.delayedCall(gsap.utils.random(1.8, 3.2), shimmer)
        }
        gsap.delayedCall(2.4, shimmer)

        // section headings gather their letters when reached
        ;(q(".mpt-sec-title") as Element[]).forEach((svg) => {
          gsap.fromTo(svg.querySelectorAll(".mpt-ch"), {
            x: () => gsap.utils.random(-60, 60),
            y: () => gsap.utils.random(-40, 40),
            rotation: () => gsap.utils.random(-25, 25),
            opacity: 0,
            filter: "blur(10px)",
            transformOrigin: "50% 60%",
          }, {
            x: 0,
            y: 0,
            rotation: 0,
            opacity: 1,
            filter: "blur(0px)",
            duration: 1.1,
            ease: "expo.out",
            stagger: { amount: 0.5, from: "random" },
            scrollTrigger: { trigger: svg, scroller, start: "top 85%", toggleActions: "play none none reverse" },
          })
        })
        const lift = (targets: Element[], trigger: Element) =>
          gsap.fromTo(
            targets,
            { y: 18, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.8, stagger: 0.08, ease: "power3.out", scrollTrigger: { trigger, scroller, start: "top 75%", toggleActions: "play none none reverse" } },
          )
        lift(q(".mpt-features .mpt-kicker, .mpt-features .mpt-lede") as Element[], featuresEl)
        lift(q(".mpt-pricing .mpt-kicker, .mpt-pricing .mpt-lede") as Element[], pricingEl)

        // features drop into place, staggered, like tiles falling into a grid
        gsap.fromTo(q(".mpt-feature"), {
          y: -70,
          rotateX: 24,
          transformPerspective: 900,
          transformOrigin: "50% 0%",
          opacity: 0,
        }, {
          y: 0,
          rotateX: 0,
          opacity: 1,
          duration: 1,
          ease: "back.out(1.4)",
          stagger: { each: 0.09, grid: "auto", from: "start" },
          clearProps: "transform",
          scrollTrigger: { trigger: q(".mpt-features-grid")[0], scroller, start: "top 82%", toggleActions: "play none none reverse" },
        })

        // plans rise and unfold, the featured one last and largest
        gsap.fromTo(q(".mpt-plan"), { y: 90, scale: 0.9, opacity: 0 }, {
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 1.1,
          ease: "expo.out",
          stagger: (i: number, el: Element) => ((el as HTMLElement).dataset.featured ? 0.28 : i * 0.08),
          clearProps: "transform",
          scrollTrigger: { trigger: q(".mpt-plans")[0], scroller, start: "top 82%", toggleActions: "play none none reverse" },
        })

        // the footer wordmark gathers its letters as you reach the end
        const foot = q(".mpt-foot-mark .mpt-ch") as Element[]
        if (foot.length) {
          gsap.fromTo(
            foot,
            { x: () => gsap.utils.random(-120, 120), y: () => gsap.utils.random(-20, 140), rotation: () => gsap.utils.random(-30, 30), opacity: 0, scale: 0.6, transformOrigin: "50% 60%" },
            {
              x: 0,
              y: 0,
              rotation: 0,
              opacity: 1,
              scale: 1,
              ease: "none",
              stagger: { amount: 0.6, from: "random" },
              scrollTrigger: { trigger: q(".mpt-foot")[0], scroller, start: "top bottom", end: "bottom bottom", scrub: 0.6 },
            },
          )
        }

        // the headline's letters lean away from the pointer
        let pending = 0
        let last = { x: -1e4, y: -1e4 }
        const offs = new WeakMap<Element, boolean>()
        const repel = () => {
          pending = 0
          heroInner.forEach((el) => {
            const r = el.getBoundingClientRect()
            const radius = r.height * 0.9
            const dx = r.left + r.width / 2 - last.x
            const dy = r.top + r.height / 2 - last.y
            const d = Math.hypot(dx, dy)
            if (d < radius) {
              const push = (1 - d / radius) * r.height * 0.14
              const nx = d ? dx / d : 0
              const ny = d ? dy / d : -1
              offs.set(el, true)
              gsap.to(el, { x: nx * push, y: ny * push, rotation: nx * 5, duration: 0.35, ease: "power3.out", overwrite: "auto" })
            } else if (offs.get(el)) {
              offs.set(el, false)
              gsap.to(el, { x: 0, y: 0, rotation: 0, duration: 0.9, ease: "elastic.out(1,0.45)", overwrite: "auto" })
            }
          })
        }
        const onMove = (e: PointerEvent) => {
          if (e.pointerType !== "mouse") return
          last = { x: e.clientX, y: e.clientY }
          if (!pending) pending = requestAnimationFrame(repel)
        }
        const onLeave = () => {
          last = { x: -1e4, y: -1e4 }
          if (!pending) pending = requestAnimationFrame(repel)
        }
        const h1 = q(".mpt-h1")[0] as HTMLElement | undefined
        h1?.addEventListener("pointermove", onMove)
        h1?.addEventListener("pointerleave", onLeave)
        self.add(() => () => {
          cancelAnimationFrame(pending)
          h1?.removeEventListener("pointermove", onMove)
          h1?.removeEventListener("pointerleave", onLeave)
        })
      }
    }, root)

    // late layout (fonts, images in an installer's page) re-measures the triggers
    let t = 0
    const ro = new ResizeObserver(() => {
      window.clearTimeout(t)
      t = window.setTimeout(() => ScrollTrigger.refresh(), 120)
    })
    ro.observe(root)

    return () => {
      window.clearTimeout(t)
      ro.disconnect()
      ctx.revert()
    }
  }, [reduced, features.length, plans.length, headline.join("|")])

  // the nav pill slides to the active link
  useIsoLayoutEffect(() => {
    const links = linksRef.current
    const pill = pillRef.current
    if (!links || !pill) return
    const place = () => {
      const a = links.querySelector('[data-nav="' + active + '"]') as HTMLElement | null
      if (!a) {
        pill.style.opacity = "0"
        return
      }
      pill.style.opacity = "1"
      pill.style.width = a.offsetWidth + "px"
      pill.style.transform = "translateX(" + a.offsetLeft + "px)"
    }
    place()
    const ro = new ResizeObserver(place)
    ro.observe(links)
    return () => ro.disconnect()
  }, [active])

  /* ---------- render ---------- */

  const rootStyle = {
    "--mpt-h": height,
    "--mpt-a1": tone.a1,
    "--mpt-a2": tone.a2,
    "--mpt-a3": tone.a3,
    "--mpt-glow": tone.glow,
    "--mpt-ink": tone.ink,
  } as React.CSSProperties

  const navLinks = (
    <>
      <button type="button" className="mpt-link" data-nav="features" aria-current={active === "features" ? "true" : undefined} onClick={() => go("features")}>
        {L.navFeatures}
      </button>
      <button type="button" className="mpt-link" data-nav="pricing" aria-current={active === "pricing" ? "true" : undefined} onClick={() => go("pricing")}>
        {L.navPricing}
      </button>
    </>
  )

  const empty = !prompt
  const ids = { h1: uid + "-h1", input: uid + "-input", menu: uid + "-menu", feat: uid + "-feat", price: uid + "-price", sheet: uid + "-sheet" }

  return (
    <div ref={rootRef} className={"mpt-root" + (className ? " " + className : "")} style={rootStyle} data-motion={reduced ? "reduced" : "full"}>
      <style>{MPT_CSS}</style>

      <div ref={skyRef} className="mpt-sky" aria-hidden="true">
        <div className="mpt-grain" />
      </div>

      <header ref={headerRef} className="mpt-header">
        <div className="mpt-bar">
          <button type="button" className="mpt-brand" onClick={() => go("home")} aria-label={brand + ", home"}>
            {logoSrc ? (
              <img src={logoSrc} alt="" className="mpt-logo" />
            ) : (
              <>
                <BrandMark letter={brand} className="mpt-mark" />
                <span>{brand}</span>
              </>
            )}
          </button>
          <nav className="mpt-links" ref={linksRef} aria-label="Sections">
            <span ref={pillRef} className="mpt-pill" aria-hidden="true" />
            {navLinks}
          </nav>
          <button type="button" className="mpt-cta" onClick={getStarted}>
            <span>{L.cta}</span>
          </button>
          <button
            type="button"
            className="mpt-burger"
            aria-expanded={sheet}
            aria-controls={ids.sheet}
            aria-label={sheet ? "Close menu" : "Open menu"}
            onClick={() => setSheet((s) => !s)}
          >
            <span />
            <span />
          </button>
        </div>
        <div ref={sheetRef} id={ids.sheet} className="mpt-sheet" data-open={sheet ? "true" : "false"}>
          <div className="mpt-sheet-inner">
            <div className="mpt-sheet-panel">
              {navLinks}
              <button type="button" className="mpt-cta mpt-cta-wide" onClick={getStarted}>
                <span>{L.cta}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main>
        <section ref={heroRef} className="mpt-hero" aria-labelledby={ids.h1}>
          <div className="mpt-hero-head">
            <h1 id={ids.h1} className="mpt-h1">
              <span className="mpt-sr">{headline.join(" ")}</span>
              {headline.map((line, i) => (
                <SerifLine key={i} text={line} />
              ))}
            </h1>
            {subhead && <p className="mpt-sub">{subhead}</p>}
          </div>

          <div className="mpt-composer-wrap">
            <form
              ref={cardRef}
              className="mpt-composer"
              data-phase={phase}
              data-nudge={nudge ? "true" : "false"}
              onSubmit={submit}
              onPointerMove={sheen}
              aria-label={L.composerLabel}
            >
              <span className="mpt-sheen" aria-hidden="true" />
              {phase === "idle" && (
                <>
                  <div className="mpt-field mpt-enter">
                    <label htmlFor={ids.input} className="mpt-sr">
                      {L.composerLabel}
                    </label>
                    <textarea
                      ref={inputRef}
                      id={ids.input}
                      className="mpt-input"
                      rows={2}
                      maxLength={2000}
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      onFocus={() => setFocused(true)}
                      onBlur={() => setFocused(false)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) submit(e)
                      }}
                    />
                    {empty && (
                      <span className="mpt-ph" aria-hidden="true">
                        {focused ? L.composerFocused : typed}
                        {!focused && <i className="mpt-caret" />}
                      </span>
                    )}
                  </div>
                  <div className="mpt-tools mpt-enter">
                    <div className="mpt-chips" role="radiogroup" aria-label={L.platformsLabel}>
                      {platforms.map((p, i) => (
                        <button
                          key={p.label}
                          type="button"
                          role="radio"
                          aria-checked={platform === i}
                          className="mpt-chip"
                          onClick={() => setPlatform(i)}
                        >
                          <PixelIcon name={p.icon} />
                          <span>{p.label}</span>
                        </button>
                      ))}
                    </div>
                    <div className="mpt-right">
                      <div className="mpt-model-wrap">
                        <button
                          ref={modelBtnRef}
                          type="button"
                          className="mpt-model"
                          aria-haspopup="menu"
                          aria-expanded={menuOpen}
                          aria-controls={ids.menu}
                          aria-label={L.modelsLabel + ": " + (models[model]?.label || "")}
                          onClick={() => setMenuOpen((o) => !o)}
                        >
                          <PixelIcon name="globe" />
                          <span>{models[model]?.label}</span>
                          <svg className="mpt-chev" viewBox="0 0 10 6" aria-hidden="true">
                            <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </button>
                        {menuOpen && (
                          <div ref={menuRef} id={ids.menu} className="mpt-menu" role="menu" aria-label={L.modelsLabel} onKeyDown={menuKeys}>
                            {models.map((m, i) => (
                              <button
                                key={m.label}
                                type="button"
                                role="menuitemradio"
                                aria-checked={model === i}
                                className="mpt-menu-item"
                                onClick={() => {
                                  setModel(i)
                                  setMenuOpen(false)
                                  modelBtnRef.current?.focus()
                                }}
                              >
                                <span>{m.label}</span>
                                {m.note && <small>{m.note}</small>}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      <span className="mpt-nofiles" title={L.noFiles}>
                        <PixelIcon name="lock" />
                        <span className="mpt-sr">{L.noFiles}</span>
                      </span>
                      <button type="submit" className="mpt-send" aria-label={L.send} data-ready={empty ? "false" : "true"}>
                        <PixelIcon name="arrow" />
                      </button>
                    </div>
                  </div>
                </>
              )}

              {phase === "done" && (
                <div className="mpt-done" role="status" aria-live="polite">
                  <div className="mpt-done-copy">
                    <span className="mpt-done-kicker mpt-enter">
                      <PixelIcon name="check" /> {L.doneKicker}
                    </span>
                    <p className="mpt-done-title mpt-enter">
                      {sent.role} {L.doneSuffix}
                    </p>
                    <p className="mpt-done-meta mpt-enter">{sent.region}</p>
                    <p className="mpt-done-prompt mpt-enter">{sent.prompt}</p>
                    <div className="mpt-done-actions mpt-enter">
                      <button type="button" className="mpt-ghost" onClick={() => reset(true)}>
                        {L.edit}
                      </button>
                      {mailto ? (
                        <a className="mpt-solid" href={mailto}>
                          {L.sendEmail}
                        </a>
                      ) : (
                        <span className="mpt-note">{L.notConnected}</span>
                      )}
                      {intakeHref && (
                        <a className="mpt-ghost" href={intakeUrl(platform)}>
                          {L.fullForm ?? "Full questionnaire"}
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="mpt-next mpt-enter">
                    <p className="mpt-next-title">{L.nextTitle}</p>
                    <ol>
                      {nextSteps.map((s, i) => (
                        <li key={i}>
                          <span aria-hidden="true">{i + 1}</span>
                          {s}
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              )}
            </form>
            <p className="mpt-hint">{L.hint}</p>
          </div>

          <button type="button" className="mpt-cue" onClick={() => go("features")} aria-label={L.scrollCue}>
            <PixelIcon name="down" />
          </button>
        </section>

        <section ref={featuresRef} className="mpt-section mpt-features" aria-labelledby={ids.feat}>
          <div className="mpt-inner">
            <div className="mpt-sec-head">
              <span className="mpt-kicker">
                <i /> {L.kickerFeatures}
              </span>
              <h2 id={ids.feat} className="mpt-h2">
                <span className="mpt-sr">{featuresTitle}</span>
                <SerifLine text={featuresTitle} className="mpt-sec-title" />
              </h2>
              <p className="mpt-lede">{featuresLede}</p>
            </div>
            <ul className="mpt-features-grid">
              {features.map((f, i) => (
                <li key={f.title} className="mpt-feature mpt-glass" onPointerMove={tilt} onPointerLeave={untilt}>
                  <span className="mpt-feature-num" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="mpt-feature-icon">
                    <PixelIcon name={f.icon} />
                  </span>
                  <h3>{f.title}</h3>
                  <p>{f.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section ref={pricingRef} className="mpt-section mpt-pricing" aria-labelledby={ids.price}>
          <div className="mpt-inner">
            <div className="mpt-sec-head">
              <span className="mpt-kicker">
                <i /> {L.kickerPricing}
              </span>
              <h2 id={ids.price} className="mpt-h2">
                <span className="mpt-sr">{pricingTitle}</span>
                <SerifLine text={pricingTitle} className="mpt-sec-title" />
              </h2>
              <p className="mpt-lede">{pricingLede}</p>
            </div>
            <ul className="mpt-plans">
              {plans.map((p) => (
                <li
                  key={p.name}
                  className="mpt-plan mpt-glass"
                  data-featured={p.featured ? "true" : undefined}
                  onPointerMove={tilt}
                  onPointerLeave={untilt}
                >
                  <div className="mpt-plan-head">
                    <h3>{p.name}</h3>
                    {p.badge && <span className="mpt-badge">{p.badge}</span>}
                  </div>
                  {p.meta && <p className="mpt-plan-meta">{p.meta}</p>}
                  <p className="mpt-plan-blurb">{p.blurb}</p>
                  <button
                    type="button"
                    className={p.featured ? "mpt-solid mpt-plan-cta" : "mpt-ghost mpt-plan-cta"}
                    onClick={() => {
                      if (intakeHref) {
                        window.location.href = intakeUrl(typeof p.role === "number" ? p.role : 0)
                        return
                      }
                      if (typeof p.role === "number") setPlatform(p.role)
                      if (phase !== "idle") reset(true)
                      go("home", true)
                    }}
                  >
                    {p.cta}
                  </button>
                  <ul className="mpt-plan-list">
                    {p.features.map((f) => (
                      <li key={f}>
                        <PixelIcon name="check" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="mpt-foot">
        <div className="mpt-inner">
          <div className="mpt-foot-mark" aria-hidden="true">
            <SerifLine text={brand} />
          </div>
          <div className="mpt-foot-row">
            <span className="mpt-foot-brand">
              {iconSrc ? <img src={iconSrc} alt="" className="mpt-icon-sm" /> : <BrandMark letter={brand} className="mpt-mark-sm" />}
              {footerNote}
            </span>
            <span className="mpt-foot-links">
              <button type="button" onClick={() => go("features")}>
                {L.navFeatures}
              </button>
              <button type="button" onClick={() => go("pricing")}>
                {L.navPricing}
              </button>
              <button type="button" onClick={() => go("home", true)}>
                {L.backToTop}
              </button>
            </span>
          </div>
          {disclaimer && <p className="mpt-disclaimer">{disclaimer}</p>}
          {legalLinks && legalLinks.length > 0 && (
            <nav className="mpt-legal" aria-label="Legal">
              {legalLinks.map((l) => (
                <a key={l.href} href={l.href}>
                  {l.label}
                </a>
              ))}
            </nav>
          )}
        </div>
      </footer>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Styles                                                              */
/* ------------------------------------------------------------------ */

const MPT_CSS = `
@font-face{font-family:"Cinzel";font-style:normal;font-display:swap;font-weight:500;src:url(${serifFont}) format("woff2")}
.mpt-root{--mpt-bg:#050506;--mpt-fg:#f5f5f6;--mpt-mute:#a3a3ab;--mpt-dim:#77777f;--mpt-line:rgba(214,228,255,.13);--mpt-glass:rgba(32,32,36,.62);--mpt-pxs:clamp(3.4px,min(.62vw + 1.6px,1.05svh + .9px),8.2px);position:relative;isolation:isolate;min-height:var(--mpt-h);background:var(--mpt-bg);color:var(--mpt-fg);overflow-x:clip;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-align:left;line-height:1.5}
.mpt-root :where(svg,canvas,img){display:block;max-width:none}
.mpt-root :where(button){font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
.mpt-root :where(h1,h2,h3,p,ul,ol,li,figure){margin:0;padding:0}
.mpt-root :where(ul,ol){list-style:none}
.mpt-root :where(button,textarea,a):focus-visible{outline:2px solid var(--mpt-a2);outline-offset:3px;border-radius:8px}
.mpt-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}

.mpt-sky{position:sticky;top:0;height:var(--mpt-h);margin-bottom:calc(var(--mpt-h) * -1);z-index:0;overflow:hidden;background:radial-gradient(60% 50% at 50% 55%,#2a2b33,transparent 70%),radial-gradient(80% 60% at 80% 120%,#2b1b2b,transparent 70%),#050506}
.mpt-canvas{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity 1.2s ease}
.mpt-root[data-sky="webgl"] .mpt-canvas{opacity:1}
.mpt-grain{position:absolute;inset:0;width:100%;height:100%;background:linear-gradient(180deg,rgba(5,5,6,.55),transparent 18%,transparent 70%,rgba(5,5,6,.6));pointer-events:none}

.mpt-header{position:sticky;top:0;z-index:30;height:0}
.mpt-bar{position:relative;display:flex;align-items:center;justify-content:space-between;gap:16px;height:72px;padding:0 clamp(18px,4.6vw,64px);transition:background-color .4s ease,box-shadow .4s ease,backdrop-filter .4s ease}
.mpt-header.is-scrolled .mpt-bar{background:rgba(8,8,10,.52);backdrop-filter:blur(18px) saturate(140%);-webkit-backdrop-filter:blur(18px) saturate(140%);box-shadow:0 1px 0 var(--mpt-line)}
.mpt-brand{display:inline-flex;align-items:center;gap:11px;font-size:18px;font-weight:600;letter-spacing:-.015em}
.mpt-logo{height:40px;width:auto;max-width:none}
.mpt-mark{width:32px;height:32px;transition:transform .5s cubic-bezier(.16,1,.3,1)}
.mpt-brand:hover .mpt-mark{transform:rotate(-8deg) scale(1.06)}
.mpt-links{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;gap:6px;padding:4px;border-radius:14px}
.mpt-pill{position:absolute;left:0;top:4px;height:calc(100% - 8px);border-radius:10px;background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);transition:transform .55s cubic-bezier(.16,1,.3,1),width .55s cubic-bezier(.16,1,.3,1),opacity .3s ease;pointer-events:none}
.mpt-link{position:relative;padding:8px 16px;font-size:16px;color:rgba(245,245,246,.86);border-radius:10px;transition:color .2s}
.mpt-link:hover,.mpt-link[aria-current="true"]{color:#fff}
.mpt-cta{display:grid;place-items:center;height:42px;padding:0 20px;border-radius:12px;font-size:15px;font-weight:550;letter-spacing:-.01em;background:linear-gradient(180deg,#3d3d41,#1c1c20);box-shadow:inset 0 1px 0 rgba(255,255,255,.12),inset 0 0 0 1px rgba(255,255,255,.06),0 6px 18px rgba(0,0,0,.35);transition:filter .2s,transform .2s}
.mpt-cta:hover{filter:brightness(1.18)}
.mpt-cta:active{transform:translateY(1px)}
.mpt-burger{display:none;width:40px;height:40px;border-radius:12px;background:rgba(255,255,255,.08);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);place-items:center;align-content:center;gap:5px}
.mpt-burger span{display:block;width:16px;height:1.6px;border-radius:2px;background:#fff;transition:transform .35s cubic-bezier(.16,1,.3,1)}
.mpt-burger[aria-expanded="true"] span:first-child{transform:translateY(3.3px) rotate(45deg)}
.mpt-burger[aria-expanded="true"] span:last-child{transform:translateY(-3.3px) rotate(-45deg)}
.mpt-sheet{display:none}

.mpt-hero{position:relative;z-index:1;container-type:inline-size;min-height:max(var(--mpt-h),600px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(30px,6.2svh,56px);padding:96px clamp(16px,4vw,40px) 88px}
.mpt-h1{display:flex;flex-direction:column;align-items:center;gap:.02em;color:#fff;filter:drop-shadow(0 4px 22px rgba(0,0,0,.55));cursor:default;font-family:"Cinzel",Georgia,"Times New Roman",serif;font-weight:500;font-size:clamp(min(47.5px,11.5cqi),min(10.5cqi,13.75svh),155px);line-height:1.08;letter-spacing:0;text-align:center}
.mpt-serif-line{display:block}
.mpt-h1 .mpt-serif-line,.mpt-word{white-space:nowrap}
.mpt-word{display:inline-block}
.mpt-ch,.mpt-chi{display:inline-block;will-change:transform}
.mpt-sp{display:inline-block;width:.24em}
.mpt-chi{transition:color .7s ease}
.mpt-chi.is-lit{color:var(--mpt-a2);transition:color .25s ease}
.mpt-ptext{height:auto;overflow:visible;fill:currentColor}
.mpt-px{transition:fill .7s ease}
.mpt-px.is-lit{fill:var(--mpt-a2);transition:fill .25s ease}

.mpt-composer-wrap{width:min(720px,100%);display:flex;flex-direction:column;align-items:center;gap:14px}
.mpt-composer{--mx:50%;--my:0%;position:relative;width:100%;border-radius:26px;padding:22px 18px 16px 24px;background:var(--mpt-glass);backdrop-filter:blur(26px) saturate(150%);-webkit-backdrop-filter:blur(26px) saturate(150%);box-shadow:inset 0 0 0 1px var(--mpt-line),inset 0 1px 0 rgba(255,255,255,.08),0 24px 70px rgba(0,0,0,.5);transition:box-shadow .35s ease}
.mpt-composer:focus-within{box-shadow:inset 0 0 0 1px rgba(214,228,255,.24),inset 0 1px 0 rgba(255,255,255,.1),0 0 0 6px rgba(255,255,255,.035),0 24px 70px rgba(0,0,0,.55)}
.mpt-composer[data-nudge="true"]{animation:mpt-nudge .45s cubic-bezier(.36,.07,.19,.97)}
@keyframes mpt-nudge{20%{transform:translateX(-7px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(2px)}}
.mpt-sheen{position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;pointer-events:none;background:radial-gradient(420px circle at var(--mx) var(--my),rgba(255,255,255,.075),transparent 55%);opacity:.9}
.mpt-field{position:relative}
.mpt-input{display:block;width:100%;min-height:52px;max-height:180px;resize:none;border:0;outline:0;background:transparent;color:var(--mpt-fg);font:inherit;font-size:16px;line-height:1.55;letter-spacing:.005em;padding:0;field-sizing:content}
.mpt-root .mpt-input:focus-visible{outline:none}
.mpt-ph{position:absolute;left:0;top:0;right:0;font-size:16px;line-height:1.55;color:#85868b;pointer-events:none;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.mpt-caret{display:inline-block;width:2px;height:1.05em;margin-left:2px;vertical-align:-2px;background:var(--mpt-a2);animation:mpt-blink 1s steps(1) infinite}
@keyframes mpt-blink{50%{opacity:0}}
.mpt-tools{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:22px}
.mpt-chips{display:flex;flex-wrap:wrap;gap:6px}
.mpt-chip{display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 11px 0 9px;border-radius:10px;font-size:12.5px;font-weight:500;color:#9d9da4;background:linear-gradient(180deg,rgba(255,255,255,.085),rgba(255,255,255,.04));box-shadow:inset 0 0 0 1px rgba(255,255,255,.06);transition:color .2s,background .2s,box-shadow .2s,transform .2s}
.mpt-chip .mpt-picon{width:12px;height:12px;fill:currentColor}
.mpt-chip:hover{color:#d4d4d8;background:linear-gradient(180deg,rgba(255,255,255,.14),rgba(255,255,255,.07))}
.mpt-chip[aria-checked="true"]{color:#fff;background:linear-gradient(180deg,rgba(255,255,255,.16),rgba(255,255,255,.08));box-shadow:inset 0 0 0 1px rgba(255,255,255,.2)}
.mpt-chip[aria-checked="true"] .mpt-picon{fill:var(--mpt-a2)}
.mpt-chip:active{transform:scale(.96)}
.mpt-right{display:flex;align-items:center;gap:6px;flex:none}
.mpt-model-wrap{position:relative}
.mpt-model{display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 10px;border-radius:10px;font-size:12.5px;color:#a3a3aa;transition:background .2s,color .2s}
.mpt-model:hover,.mpt-model[aria-expanded="true"]{background:rgba(255,255,255,.07);color:#fff}
.mpt-model .mpt-picon{width:11px;height:11px;fill:var(--mpt-a2)}
.mpt-chev{width:9px;height:6px;transition:transform .3s}
.mpt-model[aria-expanded="true"] .mpt-chev{transform:rotate(180deg)}
.mpt-menu{position:absolute;right:0;bottom:calc(100% + 10px);z-index:5;min-width:200px;padding:6px;border-radius:14px;background:rgba(22,22,26,.94);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1),0 18px 50px rgba(0,0,0,.55);transform-origin:90% 100%;animation:mpt-pop .28s cubic-bezier(.16,1,.3,1)}
@keyframes mpt-pop{from{opacity:0;transform:translateY(6px) scale(.96)}}
.mpt-menu-item{display:flex;width:100%;align-items:baseline;justify-content:space-between;gap:16px;padding:9px 10px;border-radius:9px;font-size:13.5px;text-align:left}
.mpt-menu-item small{font-size:11.5px;color:#7d7d85}
.mpt-menu-item:hover,.mpt-menu-item:focus-visible{background:rgba(255,255,255,.08)}
.mpt-menu-item[aria-checked="true"] span{color:var(--mpt-a2)}
.mpt-send{position:relative;width:38px;height:38px;margin-left:4px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(160deg,var(--mpt-a1),var(--mpt-a2) 48%,var(--mpt-a3));box-shadow:inset 0 1px 0 rgba(255,255,255,.55),0 4px 16px var(--mpt-glow);transition:transform .3s cubic-bezier(.16,1,.3,1),filter .2s,opacity .3s}
.mpt-send .mpt-picon{width:14px;height:14px;fill:var(--mpt-ink)}
.mpt-send[data-ready="false"]{filter:saturate(.35) brightness(.8)}
.mpt-send[data-ready="true"]{animation:mpt-ready 2.4s ease-in-out infinite}
@keyframes mpt-ready{50%{box-shadow:inset 0 1px 0 rgba(255,255,255,.55),0 4px 26px var(--mpt-glow),0 0 0 6px rgba(255,255,255,.04)}}
.mpt-send:hover{transform:scale(1.07)}
.mpt-send:active{transform:scale(.94)}
.mpt-hint{font-size:12px;color:var(--mpt-mute);letter-spacing:.01em;text-shadow:0 1px 8px rgba(0,0,0,.8)}
.mpt-hint kbd{font:inherit;font-size:11px;padding:1px 6px;border-radius:5px;background:rgba(20,20,24,.7);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);color:#e2e2e7}

.mpt-ghost,.mpt-solid{display:inline-grid;place-items:center;height:38px;padding:0 16px;border-radius:11px;font-size:14px;font-weight:550;letter-spacing:-.005em;transition:background .2s,filter .2s,transform .2s}
.mpt-ghost,.mpt-ghost:visited{color:#fff;text-decoration:none;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}
.mpt-done-actions .mpt-ghost,.mpt-done-actions .mpt-solid{font-weight:700}
.mpt-ghost:hover{background:rgba(255,255,255,.13)}
.mpt-solid{color:var(--mpt-ink);background:linear-gradient(160deg,var(--mpt-a1),var(--mpt-a2) 55%,var(--mpt-a3));box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 6px 20px var(--mpt-glow)}
.mpt-solid:hover{filter:brightness(1.06)}
.mpt-ghost:active,.mpt-solid:active{transform:translateY(1px)}

.mpt-done{display:grid;grid-template-columns:1fr auto;gap:22px;align-items:center}
.mpt-done-copy{display:flex;flex-direction:column;gap:8px;min-width:0}
.mpt-done-kicker{display:inline-flex;align-items:center;gap:7px;font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--mpt-a2)}
.mpt-done-kicker .mpt-picon{width:12px;height:12px;fill:currentColor}
.mpt-done-title{font-size:26px;font-weight:650;letter-spacing:-.025em;line-height:1.1}
.mpt-done-prompt{font-size:13.5px;color:var(--mpt-mute);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.mpt-done-actions{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}

.mpt-cue{position:absolute;left:50%;bottom:26px;width:40px;height:40px;margin-left:-20px;border-radius:12px;display:grid;place-items:center;color:rgba(255,255,255,.7);transition:color .2s,background .2s}
.mpt-cue .mpt-picon{width:14px;height:14px;fill:currentColor;animation:mpt-bob 2s cubic-bezier(.45,0,.55,1) infinite}
.mpt-cue:hover{color:#fff;background:rgba(255,255,255,.06)}
@keyframes mpt-bob{50%{transform:translateY(5px)}}

.mpt-section{position:relative;z-index:1;padding:clamp(96px,16svh,170px) clamp(16px,4vw,40px)}
.mpt-features{padding-bottom:clamp(56px,9svh,110px)}
.mpt-inner{width:min(1140px,100%);margin:0 auto;container-type:inline-size}
.mpt-sec-head{display:flex;flex-direction:column;align-items:center;text-align:center;gap:18px;margin-bottom:clamp(44px,7svh,72px)}
.mpt-kicker{display:inline-flex;align-items:center;gap:8px;height:28px;padding:0 12px;border-radius:999px;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#d8d8dd;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
.mpt-kicker i{width:6px;height:6px;border-radius:1.5px;background:var(--mpt-a2);box-shadow:0 0 10px var(--mpt-a2)}
.mpt-h2{color:#fff;filter:drop-shadow(0 4px 20px rgba(0,0,0,.45))}
.mpt-h2,.mpt-foot-mark{font-family:"Cinzel",Georgia,"Times New Roman",serif;font-weight:500}
.mpt-h2{font-size:clamp(32px,min(5.4cqi,8svh),72px);line-height:1.12;letter-spacing:0;text-wrap:balance}
.mpt-lede{max-width:54ch;font-size:clamp(15px,1.25vw,17px);color:#c4c4cb;text-shadow:0 1px 12px rgba(0,0,0,.5)}

.mpt-glass{--mx:50%;--my:50%;position:relative;border-radius:22px;background:radial-gradient(360px circle at var(--mx) var(--my),rgba(255,255,255,.09),transparent 60%),linear-gradient(180deg,rgba(255,255,255,.075),rgba(255,255,255,.03)),rgba(12,12,16,.46);backdrop-filter:blur(20px) saturate(140%);-webkit-backdrop-filter:blur(20px) saturate(140%);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1),inset 0 1px 0 rgba(255,255,255,.12),0 20px 50px rgba(0,0,0,.28);transform-style:preserve-3d;will-change:transform}
.mpt-features-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.mpt-feature{padding:26px 24px 28px;display:flex;flex-direction:column;gap:10px;min-height:220px}
.mpt-feature h3{font-size:18px;font-weight:600;letter-spacing:-.015em;margin-top:10px}
.mpt-feature p{font-size:14.5px;line-height:1.6;color:#c9cad1}
.mpt-feature-num{position:absolute;top:22px;right:22px;font-size:12px;font-variant-numeric:tabular-nums;color:rgba(255,255,255,.32);letter-spacing:.06em}
.mpt-feature-icon{width:46px;height:46px;border-radius:13px;display:grid;place-items:center;background:linear-gradient(160deg,rgba(255,255,255,.16),rgba(255,255,255,.04));box-shadow:inset 0 0 0 1px rgba(255,255,255,.14),inset 0 1px 0 rgba(255,255,255,.2)}
.mpt-feature-icon .mpt-picon{width:20px;height:20px;fill:#fff;transition:fill .3s,transform .5s cubic-bezier(.16,1,.3,1)}
.mpt-feature:hover .mpt-feature-icon .mpt-picon{fill:var(--mpt-a2);transform:scale(1.12)}

.mpt-plans{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;align-items:stretch}
.mpt-plan{padding:28px 26px;display:flex;flex-direction:column;gap:14px}
.mpt-plan[data-featured]{background:radial-gradient(360px circle at var(--mx) var(--my),rgba(255,255,255,.12),transparent 60%),linear-gradient(180deg,rgba(255,255,255,.11),rgba(255,255,255,.045));box-shadow:inset 0 0 0 1px rgba(255,255,255,.18),inset 0 1px 0 rgba(255,255,255,.2),0 0 0 1px var(--mpt-glow),0 30px 80px rgba(0,0,0,.35),0 0 60px -20px var(--mpt-glow)}
.mpt-plan-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
.mpt-plan h3{font-size:19px;font-weight:600;letter-spacing:-.015em}
.mpt-badge{font-size:11px;font-weight:650;letter-spacing:.04em;padding:4px 9px;border-radius:999px;color:var(--mpt-ink);background:linear-gradient(160deg,var(--mpt-a1),var(--mpt-a2))}
.mpt-plan-blurb{font-size:14px;color:#acadb5;min-height:2.6em}
.mpt-plan-cta{width:100%;height:44px}
.mpt-plan-list{display:grid;gap:10px;margin-top:8px;padding-top:18px;border-top:1px solid rgba(255,255,255,.08)}
.mpt-plan-list li{display:flex;align-items:center;gap:10px;font-size:14px;color:#cfd0d6}
.mpt-plan-list .mpt-picon{width:12px;height:12px;fill:var(--mpt-a2);flex:none}

.mpt-foot{position:relative;z-index:1;padding:clamp(60px,10svh,110px) clamp(16px,4vw,40px) 36px;background:linear-gradient(180deg,transparent,rgba(5,5,6,.75) 40%)}
.mpt-foot-mark{display:flex;justify-content:center;color:rgba(255,255,255,.92);margin-bottom:clamp(40px,7svh,70px)}
.mpt-foot-mark{font-size:clamp(36px,14cqi,190px);line-height:1;letter-spacing:0}
.mpt-foot-row{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding-top:22px;border-top:1px solid rgba(255,255,255,.08);font-size:13.5px;color:var(--mpt-mute)}
.mpt-foot-brand{display:inline-flex;align-items:center;gap:10px}
.mpt-mark-sm{width:22px;height:22px}
.mpt-icon-sm{height:30px;width:auto;max-width:none}
.mpt-foot-links{display:flex;gap:20px}
.mpt-foot-links button{color:var(--mpt-mute);transition:color .2s}
.mpt-foot-links button:hover{color:#fff}


.mpt-hero-head{display:flex;flex-direction:column;align-items:center;gap:clamp(16px,2.6svh,26px)}
.mpt-sub{max-width:60ch;text-align:center;font-size:clamp(15px,1.2vw,17px);line-height:1.55;color:#d6d6dc;text-shadow:0 1px 14px rgba(0,0,0,.75)}
.mpt-nofiles{width:30px;height:34px;display:grid;place-items:center;color:#8d8d95;cursor:help}
.mpt-nofiles .mpt-picon{width:12px;height:12px;fill:currentColor}
.mpt-done{grid-template-columns:minmax(0,1fr) minmax(0,.95fr);align-items:start}
.mpt-done-title{font-size:22px}
.mpt-done-meta{font-size:12.5px;color:var(--mpt-a2);letter-spacing:.02em}
.mpt-done-prompt{-webkit-line-clamp:3}
.mpt-root a.mpt-solid{text-decoration:none}
.mpt-note{align-self:center;font-size:12.5px;color:var(--mpt-mute);max-width:30ch;line-height:1.4}
.mpt-next{padding:14px 16px;border-radius:16px;background:rgba(255,255,255,.04);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
.mpt-next-title{font-size:11.5px;font-weight:650;letter-spacing:.08em;text-transform:uppercase;color:#d8d8dd;margin-bottom:10px}
.mpt-next ol{display:grid;gap:9px}
.mpt-next li{display:grid;grid-template-columns:20px 1fr;gap:8px;font-size:13px;line-height:1.45;color:#c4c4cb}
.mpt-next li span{width:20px;height:20px;border-radius:6px;display:grid;place-items:center;font-size:11px;font-weight:650;color:var(--mpt-ink);background:linear-gradient(160deg,var(--mpt-a1),var(--mpt-a2))}
.mpt-plan-meta{font-size:13px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--mpt-a2)}
.mpt-legal{display:flex;flex-wrap:wrap;gap:18px;margin-top:14px;font-size:12.5px}.mpt-legal a{color:var(--mpt-mute);text-decoration:none}.mpt-legal a:hover{color:var(--mpt-fg)}
.mpt-disclaimer{margin-top:18px;font-size:12px;line-height:1.55;color:var(--mpt-dim);max-width:90ch}

@media (max-width:980px){
.mpt-features-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
.mpt-plans{grid-template-columns:minmax(0,1fr);max-width:520px;margin:0 auto}
}
@media (max-width:760px){
.mpt-links,.mpt-bar>.mpt-cta{display:none}
.mpt-burger{display:grid}
.mpt-bar{height:64px}
.mpt-logo{height:28px}
.mpt-sheet{display:grid;position:absolute;top:70px;left:14px;right:14px;grid-template-rows:0fr;transition:grid-template-rows .4s cubic-bezier(.16,1,.3,1);pointer-events:none}
.mpt-sheet[data-open="true"]{grid-template-rows:1fr;pointer-events:auto}
.mpt-sheet-inner{overflow:hidden;min-height:0}
.mpt-sheet-panel{display:grid;gap:4px;padding:12px;border-radius:18px;background:rgba(20,20,24,.92);backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1),0 20px 50px rgba(0,0,0,.5)}
.mpt-sheet .mpt-link{text-align:left;padding:12px;font-size:16px}
.mpt-cta-wide{width:100%;margin-top:6px}
.mpt-hero{padding-top:84px;gap:30px;--mpt-pxs:6px}
.mpt-composer{padding:18px 14px 14px 18px;border-radius:22px}
.mpt-tools{flex-direction:column;align-items:stretch;gap:14px;margin-top:16px}
.mpt-right{justify-content:flex-end}
.mpt-model-wrap{margin-right:auto}
.mpt-menu{left:0;right:auto;transform-origin:10% 100%}
.mpt-features-grid{grid-template-columns:minmax(0,1fr)}
.mpt-feature{min-height:0}
.mpt-done{grid-template-columns:minmax(0,1fr)}
.mpt-hint{display:none}
}
@media (max-width:420px){
.mpt-chip{height:30px;padding:0 9px 0 8px;font-size:12px}
.mpt-input,.mpt-ph{font-size:15px}
}

.mpt-root[data-motion="reduced"] *{animation:none;transition-duration:.01ms}
@media (prefers-reduced-motion:reduce){
.mpt-root *{animation:none;transition-duration:.01ms}
}
`
