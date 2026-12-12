/**
 * Renders the 1200×630 social cards (Open Graph / Twitter) for every page and article into public/og (JPEG),
 * plus public/logo.png for structured data. Arabic needs real text shaping, which is why these are
 * rendered in a browser ahead of time instead of at request time.
 *
 *   pnpm --filter @keclinic/web og           # only cards that are missing
 *   pnpm --filter @keclinic/web og --force   # redraw everything
 *
 * Needs Playwright with Chromium (npx playwright install chromium) on the machine that runs it.
 * Commit the images it writes.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { ar } from "../src/content/ar";
import { en } from "../src/content/en";
import { ru } from "../src/content/ru";
import { de } from "../src/content/de";
import { legal } from "../src/content/legal";
import { categories, categoryKeys, posts } from "../src/content/blog";
import { featureCopy } from "../src/content/features";
import { specialtyList } from "../src/content/specialties";
import { why } from "../src/content/why";
import { hasPage, ogImage, PAGES, type Locale } from "../src/lib/site";

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, "..");
const force = process.argv.includes("--force");
const font = (f: string) => readFileSync(path.join(root, "node_modules/@fontsource-variable/readex-pro/files", f)).toString("base64");
const fonts =
  ["readex-pro-arabic-wght-normal.woff2", "readex-pro-latin-wght-normal.woff2"].map((f) => `@font-face{font-family:Readex;src:url(data:font/woff2;base64,${font(f)}) format("woff2");font-weight:160 700}`).join("") +
  // Readex has no Cyrillic: Russian cards fall back to Inter.
  `@font-face{font-family:Inter;src:url(data:font/woff2;base64,${readFileSync(path.join(root, "node_modules/@fontsource-variable/inter/files/inter-cyrillic-wght-normal.woff2")).toString("base64")}) format("woff2");font-weight:100 900}`;
const icon = readFileSync(path.join(root, "src/app/(ar)/icon.svg"), "utf8");

type Card = { l: Locale; path: string; eyebrow: string; title: string; foot: string };

function pageCards(): Card[] {
  const out: Card[] = [];
  for (const d of [ar, en, ru, de]) {
    const l = d.locale as Locale;
    const bl = l === "ar" ? "ar" : "en";
    const lg = legal[bl];
    const map: Record<(typeof PAGES)[number], [string, string]> = {
      "/": [d.home.hero.badge, d.meta.title.split(" · ")[1] ?? d.meta.title],
      "/features": [d.features.hero.eyebrow, d.features.hero.title],
      "/specialties": [d.specialtiesPage.hero.eyebrow, d.specialtiesPage.hero.title],
      "/pricing": [d.pricing.hero.eyebrow, d.pricing.hero.title],
      "/egypt": [d.market.eg.eyebrow, d.market.eg.title],
      "/saudi": [d.market.sa.eyebrow, d.market.sa.title],
      "/contact": [d.contact.eyebrow, d.contact.title],
      "/why-keclinic": [why[l].eyebrow, why[l].title],
      "/integrations": [d.integrationsPage.eyebrow, d.integrationsPage.title],
      "/faq": [d.faqPage.eyebrow, d.faqPage.title],
      "/changelog": [d.changelog.eyebrow, d.changelog.title],
      "/blog": [d.blog.eyebrow, d.blog.title],
      "/privacy": [d.footer.legal, lg.privacy.title],
      "/terms": [d.footer.legal, lg.terms.title],
    };
    if (l === "ru" || l === "de") {
      for (const p of PAGES) if (hasPage(l, p)) out.push({ l, path: p, eyebrow: map[p][0], title: map[p][1], foot: d.common.trialNote });
      for (const sp of specialtyList) out.push({ l, path: `/specialties/${sp.slug}`, eyebrow: sp[l].eyebrow, title: sp[l].title, foot: d.common.trialNote });
      for (const f of featureCopy(l)) out.push({ l, path: `/features/${f.id}`, eyebrow: `${d.features.hero.eyebrow} · ${f.eyebrow}`, title: f.title, foot: d.common.trialNote });
      continue;
    }
    for (const p of PAGES) out.push({ l, path: p, eyebrow: map[p][0], title: map[p][1], foot: d.common.trialNote });
    for (const sp of specialtyList) out.push({ l, path: `/specialties/${sp.slug}`, eyebrow: sp[l].eyebrow, title: sp[l].title, foot: d.common.trialNote });
    for (const f of featureCopy(l)) out.push({ l, path: `/features/${f.id}`, eyebrow: `${d.features.hero.eyebrow} · ${f.eyebrow}`, title: f.title, foot: d.common.trialNote });
    for (const k of categoryKeys) out.push({ l, path: `/blog/category/${k}`, eyebrow: d.blog.eyebrow, title: categories[k][l].name, foot: categories[k][l].description });
    for (const p of posts) out.push({ l, path: `/blog/${p.slug}`, eyebrow: `${d.blog.eyebrow} · ${categories[p.category][l].name}`, title: p[l].title, foot: d.footer.tagline });
  }
  return out;
}

const html = (c: Card) => `<!doctype html><html lang="${c.l}" dir="${c.l === "ar" ? "rtl" : "ltr"}"><head><meta charset="utf-8"><style>${fonts}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;font-family:Readex,Inter,sans-serif;background:#0b0b10;color:#fff;position:relative}
.bg{position:absolute;inset:0;overflow:hidden}
.grid{position:absolute;inset:0;background-image:linear-gradient(to right,rgb(255 255 255/.05) 1px,transparent 1px),linear-gradient(to bottom,rgb(255 255 255/.05) 1px,transparent 1px);background-size:56px 56px;mask-image:radial-gradient(ellipse at 70% 20%,#000 20%,transparent 75%)}
.glow{position:absolute;top:-220px;inset-inline-end:-120px;width:760px;height:520px;border-radius:50%;background:rgb(245 158 11/.28);filter:blur(90px)}
.wrap{position:relative;height:100%;padding:64px 72px;display:flex;flex-direction:column}
.brand{display:flex;align-items:center;gap:16px;font-size:30px;font-weight:600;letter-spacing:-.01em}
.brand svg{width:56px;height:56px}
.eyebrow{margin-top:52px;align-self:flex-start;border:1px solid rgb(255 255 255/.12);background:rgb(255 255 255/.06);color:#fde68a;border-radius:999px;padding:8px 20px;font-size:24px}
h1{margin-top:26px;font-size:${c.title.length > 70 ? 50 : c.title.length > 45 ? 58 : 66}px;line-height:1.22;font-weight:600;letter-spacing:-.02em;max-width:1040px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;text-wrap:balance}
.foot{margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:24px;font-size:24px;color:rgb(255 255 255/.55)}
.foot span:first-child{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.url{direction:ltr;color:#fcd34d;font-weight:500;flex-shrink:0}
.bar{position:absolute;bottom:0;inset-inline:0;height:8px;background:linear-gradient(90deg,#fcd34d,#f59e0b,#b45309)}
</style></head><body><div class="bg"><div class="grid"></div><div class="glow"></div></div><div class="wrap">
<div class="brand">${icon}<span>${c.l === "ar" ? "كي كلينك" : "KeClinic"}</span></div>
<div class="eyebrow">${c.eyebrow}</div><h1>${c.title}</h1>
<div class="foot"><span>${c.foot}</span><span class="url">keclinic.online</span></div></div><div class="bar"></div></body></html>`;

async function main() {
  let chromium;
  try {
    ({ chromium } = require("playwright"));
  } catch {
    console.error("Playwright is not installed. Run: npm i -g playwright && npx playwright install chromium");
    process.exit(1);
  }
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  let made = 0;
  for (const c of pageCards()) {
    const file = path.join(root, "public", ogImage(c.l, c.path));
    if (!force && existsSync(file)) continue;
    mkdirSync(path.dirname(file), { recursive: true });
    await page.setContent(html(c), { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: file, type: "jpeg", quality: 82 });
    made++;
  }
  const logo = path.join(root, "public/logo.png");
  if (force || !existsSync(logo)) {
    const p2 = await browser.newPage({ viewport: { width: 512, height: 512 } });
    await p2.setContent(`<html><body style="margin:0;background:transparent">${icon.replace("<svg ", '<svg width="512" height="512" ')}</body></html>`);
    writeFileSync(logo, await p2.screenshot({ omitBackground: true, type: "png" }));
  }
  await browser.close();
  console.log(`Social cards: ${made} drawn.`);
}

main();
