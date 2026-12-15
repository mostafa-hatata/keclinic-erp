/**
 * Packs the WP_EXPORT build (.next-wp) into one JSON file the WordPress importer reads.
 * New URL scheme on WordPress: English at the root, Arabic under /ar, Russian and German stay under /ru and /de.
 *   node scripts/wp-export/bundle.mjs <out-dir>
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const root = path.resolve(import.meta.dirname, "../..");
const app = path.join(root, ".next-wp/server/app");
const out = path.resolve(process.argv[2] ?? path.join(root, "public/wp-export"));
const SITE = "https://keclinic.online";

const sitemap = fs.readFileSync(path.join(app, "sitemap.xml.body"), "utf8");
const urls = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => {
  const loc = m[1].match(/<loc>([^<]+)/)[1].replace(SITE, "") || "/";
  const alt = Object.fromEntries([...m[1].matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map((x) => [x[1], x[2].replace(SITE, "") || "/"]));
  return { loc, alt };
});

/** Old path to new path. */
export function newPath(p) {
  if (p === "/en") return "/";
  if (p.startsWith("/en/")) return p.slice(3);
  if (/^\/(ru|de)(\/|$)/.test(p)) return p;
  if (p === "/") return "/ar";
  return "/ar" + p;
}
const ASSET = /^\/(_next|og\/|icon|apple-icon|favicon|logo\.png|llms\.txt|robots\.txt|sitemap\.xml|wp-export)/;
const rewrite = (html) =>
  html
    // Absolute links to the site (JSON-LD, canonical-looking links): keep the host as a placeholder.
    .replace(/https:\/\/keclinic\.online(\/[^"'\s<>)\\]*)?/g, (_m, p = "/") => {
      if (ASSET.test(p)) return `{{site}}${p}`;
      const base = p.split(/[?#]/)[0];
      const rest = p.match(/[?#].*/)?.[0] ?? "";
      // Site-wide schema ids ("/#organization") stay on the root.
      if (base === "/" && rest.startsWith("#")) return `{{site}}/${rest}`;
      return `{{site}}${newPath(base) + rest}`;
    })
    // Root-relative links.
    .replace(/(href|action)="(\/[^"]*)"/g, (_m, a, p) => {
      if (p.startsWith("//") || ASSET.test(p)) return `${a}="${p}"`;
      const [base, rest = ""] = p.split(/(?=[?#])/);
      return `${a}="${newPath(base)}${rest}"`;
    })
    .replace(/\/(?:(?:ar|ru|de)\/)?__ALT_(\w+)__/g, "{{alt:$1}}")
    // Photos from public/photos ship as theme assets (see icons below).
    .replace(/(src|srcSet|srcset)="([^"]*\/photos\/[^"]*)"/g, (_m, a, v) => `${a}="${v.replace(/(^|\s)\/photos\//g, "$1/wp-content/themes/keclinic/assets/")}"`);

const fileFor = (p) => {
  const rel = p === "/" ? "index" : p.slice(1);
  const f = [path.join(app, `${rel}.html`), path.join(app, "(ar)", `${rel}.html`)].find((x) => fs.existsSync(x));
  if (!f) throw new Error(`no html for ${p}`);
  return fs.readFileSync(f, "utf8");
};
const attr = (html, re) => html.match(re)?.[1]?.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const between = (html, open, close) => {
  const a = html.indexOf(open);
  if (a < 0) return "";
  const b = html.indexOf(close, a);
  return html.slice(a, b + close.length);
};
const stripScripts = (h) => h.replace(/<script(?![^>]*application\/ld\+json)[\s\S]*?<\/script>/g, "");

const pages = urls.map(({ loc, alt }) => {
  const html = fileFor(loc);
  const lang = loc.match(/^\/(en|ru|de)(\/|$)/)?.[1] ?? "ar";
  const head = html.slice(0, html.indexOf("</head>"));
  const body = html.slice(html.indexOf("<body"));
  const mainOpen = body.indexOf("<main");
  const mainStart = body.indexOf(">", mainOpen) + 1;
  const mainEnd = body.lastIndexOf("</main>");
  const ld = [...body.slice(0, body.indexOf("<header")).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  return {
    old: loc,
    path: newPath(loc),
    lang,
    // Every other language this page exists in: { ar: "/ar/x", ru: "/ru/x", ... }.
    alts: Object.fromEntries(Object.entries(alt).filter(([l]) => l !== "x-default" && l !== lang).map(([l, p]) => [l, newPath(p)])),
    title: attr(head, /<title>([^<]*)<\/title>/),
    desc: attr(head, /<meta name="description" content="([^"]*)"/),
    og: attr(head, /<meta property="og:image" content="([^"]*)"/)?.replace(SITE, ""),
    type: attr(head, /<meta property="og:type" content="([^"]*)"/),
    published: attr(head, /<meta property="article:published_time" content="([^"]*)"/) ?? null,
    modified: attr(head, /<meta property="article:modified_time" content="([^"]*)"/) ?? null,
    ld: ld.map(rewrite),
    main: rewrite(stripScripts(body.slice(mainStart, mainEnd))),
  };
});

// Site chrome per language, from each home page.
const chrome = {};
for (const [lang, p] of [["en", "/en"], ["ar", "/"], ["ru", "/ru"], ["de", "/de"]]) {
  const body = fileFor(p).slice(fileFor(p).indexOf("<body"));
  const afterMain = body.slice(body.lastIndexOf("</main>") + 7);
  const footer = between(afterMain, "<footer", "</footer>");
  const tail = stripScripts(afterMain.slice(afterMain.indexOf("</footer>") + 9).replace(/<\/body>[\s\S]*$/, ""));
  chrome[lang] = {
    header: rewrite(between(body, "<header", "</header>")),
    footer: rewrite(footer),
    // WhatsApp button (every page) and the phone sticky CTA (home only; kept separately).
    fab: rewrite(tail.replace(/<div[^>]*data-kc-sticky[\s\S]*?<\/p><\/div>/, "")),
    sticky: rewrite(tail.match(/<div[^>]*data-kc-sticky[\s\S]*?<\/p><\/div>/)?.[0] ?? ""),
    htmlAttrs: fileFor(p).match(/<html([^>]*)>/)[1],
  };
}

const cssFile = fs.readdirSync(path.join(root, ".next-wp/static/chunks")).find((f) => f.endsWith(".css"));
const css = fs.readFileSync(path.join(root, ".next-wp/static/chunks", cssFile), "utf8").replace(/url\(\.\.\/media\//g, "url(fonts/");
const fonts = Object.fromEntries(
  fs.readdirSync(path.join(root, ".next-wp/static/media")).filter((f) => f.endsWith(".woff2")).map((f) => [f, fs.readFileSync(path.join(root, ".next-wp/static/media", f)).toString("base64")]),
);
const llms = fs.existsSync(path.join(app, "llms.txt.body")) ? rewrite(fs.readFileSync(path.join(app, "llms.txt.body"), "utf8")) : "";

const icons = {
  "icon.svg": fs.readFileSync(path.join(root, "src/app/en/icon.svg")).toString("base64"),
  "logo.png": fs.readFileSync(path.join(root, "public/logo.png")).toString("base64"),
  ...Object.fromEntries(
    fs.readdirSync(path.join(root, "public/photos")).filter((f) => f.endsWith(".webp")).map((f) => [f, fs.readFileSync(path.join(root, "public/photos", f)).toString("base64")]),
  ),
};
const bundle = { built: new Date().toISOString(), pages, chrome, css, fonts, llms, icons };
fs.mkdirSync(out, { recursive: true });
const json = JSON.stringify(bundle);
fs.writeFileSync(path.join(out, "bundle.json.gz"), zlib.gzipSync(json, { level: 9 }));
console.log(`${pages.length} pages, ${(json.length / 1e6).toFixed(2)} MB json, ${(fs.statSync(path.join(out, "bundle.json.gz")).size / 1e6).toFixed(2)} MB gz`);
