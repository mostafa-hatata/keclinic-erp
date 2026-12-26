// Records the tutorial videos from the real app with an ElevenLabs voiceover.
//
//   node scripts/tutorials/record.mjs [--base http://localhost:3001] [--only welcome,services] [--voice welcome] [--dry]
//
// Every scene is always played (later ones need the patient, booking... made by
// earlier ones); --only limits which ones are written to public/tutorials.
//
// Needs a running platform (next dev or start) on an empty local database,
// Playwright with Chromium, ffmpeg, and ELEVENLABS_API_KEY (unless --dry, which
// times the videos without a voice). Writes public/tutorials/<id>.mp4, a poster
// .jpg, and English + Arabic captions (.en.vtt, .ar.vtt).
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CURSOR_SCRIPT, helpers } from "./helpers.mjs";
import { scenes as tasks } from "./scenes.mjs";
import { tours } from "./tours.mjs";

// task videos first: they make the data (patients, visits, invoices) the page tours show
const scenes = [...tasks, ...tours];

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const here = dirname(fileURLToPath(import.meta.url));
const OUT = join(here, "../../public/tutorials");
const CACHE = join(here, ".cache");
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg("--base", "http://localhost:3001");
const ONLY = arg("--only", "")?.split(",").filter(Boolean);
const DRY = process.argv.includes("--dry");
// videos are captions only; --voice adds an ElevenLabs voice to the scenes named
const VOICED = arg("--voice", "")?.split(",").filter(Boolean) ?? [];
const VOICE = process.env.ELEVENLABS_VOICE_ID || "EXAVITQu4vr4xnSDxMaL"; // "Sarah", a premade voice
const MODEL = process.env.ELEVENLABS_MODEL || "eleven_multilingual_v2";
const W = 1280, H = 720;
mkdirSync(OUT, { recursive: true });
mkdirSync(CACHE, { recursive: true });

const probe = (f) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim());

/** Narration for one line, cached by text so re-runs cost no credits. */
async function speak(text, silent = DRY) {
  // without a voice, leave time to read the caption instead
  if (silent) return { file: null, dur: Math.max(3, text.split(/\s+/).length / 2.1 + 0.6) };
  const file = join(CACHE, createHash("sha1").update(`${VOICE}|${MODEL}|${text}`).digest("hex") + ".mp3");
  if (!existsSync(file)) {
    const headers = { "content-type": "application/json", accept: "audio/mpeg" };
    if (process.env.ELEVENLABS_API_KEY) headers["xi-api-key"] = process.env.ELEVENLABS_API_KEY;
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_128`, {
      method: "POST",
      headers,
      body: JSON.stringify({ text, model_id: MODEL, voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.15, use_speaker_boost: true } }),
    });
    if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${await res.text()}`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return { file, dur: probe(file) };
}

/** A fresh clinic, set up through the real onboarding, so every video starts clean. */
async function newClinic(browser) {
  const email = `tour-${Date.now()}@nour-clinic.test`;
  const res = await fetch(`${BASE}/api/auth/sign-up/email`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: BASE },
    body: JSON.stringify({ email, password: "Tour-12345678", name: "Nour Hassan" }),
  });
  if (!res.ok) throw new Error(`sign-up ${res.status}: ${await res.text()}`);
  const token = res.headers.getSetCookie().map((c) => c.match(/^better-auth\.session_token=([^;]+)/)?.[1]).find(Boolean);
  const cookies = [
    { name: "better-auth.session_token", value: token, url: BASE },
    { name: "lang", value: "en", url: BASE },
    { name: "kc_promo_kechat", value: "1", url: BASE },
  ];
  const ctx = await browser.newContext({ viewport: { width: W, height: H } });
  await ctx.addCookies(cookies);
  const p = await ctx.newPage();
  await p.goto(`${BASE}/onboarding`, { waitUntil: "networkidle" });
  await p.fill("#cname", "Nour Clinic");
  await p.click("text=Next");
  await p.click("text=Dental");
  await p.click("text=Dermatology");
  await p.click("text=Next");
  await p.locator("button").filter({ hasText: /2/ }).first().click();
  await p.click("text=Next");
  await p.fill("#city", "Cairo");
  await p.click("text=Next");
  await p.click("text=Open my clinic");
  await p.waitForURL("**/dashboard", { timeout: 60000 });
  // compile every page once so the dev server doesn't stall mid-recording
  for (const path of ["/dashboard", "/services", "/patients", "/appointments", "/finance/cash", "/finance/invoices/new", "/inventory", "/team"]) {
    await p.goto(BASE + path, { waitUntil: "networkidle" });
  }
  await ctx.close();
  return cookies;
}

const ts = (s) => {
  const ms = Math.max(0, Math.round(s * 1000));
  const p = (n, l = 2) => String(n).padStart(l, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)}.${p(ms % 1000, 3)}`;
};
/** Split a long line into caption-sized cues, timed by length. */
function cues(text, start, dur) {
  const parts = text.split(/(?<=[.,،!?؟])\s+/).reduce((acc, s) => {
    const last = acc[acc.length - 1];
    if (last && (last + " " + s).length <= 80) acc[acc.length - 1] = last + " " + s;
    else acc.push(s);
    return acc;
  }, []);
  const total = parts.reduce((n, s) => n + s.length, 0);
  let t = start;
  return parts.map((s) => {
    const d = (dur * s.length) / total;
    const c = `${ts(t)} --> ${ts(t + d)}\n${s}`;
    t += d;
    return c;
  });
}

async function record(browser, scene, cookies, write) {
  const tmp = join(CACHE, "raw", scene.id);
  rmSync(tmp, { recursive: true, force: true });
  const lines = [];
  const silent = DRY || !VOICED.includes(scene.id);
  for (const st of scene.steps) lines.push(await speak(st.say, silent));
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: tmp, size: { width: W, height: H } } });
  await ctx.addCookies(cookies);
  await ctx.addInitScript(CURSOR_SCRIPT);
  // keep the guided setup popup closed: the videos show the pages behind it
  // and the assistant's daily tip bubble, which would cover the buttons we point at
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem("kc-guide", JSON.stringify({ status: "skipped" }));
      localStorage.setItem("kc-dock-bubble", new Date().toISOString().slice(0, 10));
    } catch {}
  });
  const page = await ctx.newPage();
  const born = Date.now();
  const h = helpers(page, BASE);
  if (scene.start) await h.goto(scene.start);
  const t0 = Date.now();
  const marks = [];
  for (const [i, st] of scene.steps.entries()) {
    const at = (Date.now() - t0) / 1000;
    marks.push(at);
    await st.run(h);
    const left = lines[i].dur + 0.45 - (Date.now() - t0) / 1000 + at;
    if (left > 0) await h.sleep(left * 1000);
  }
  await h.sleep(900);
  const length = (Date.now() - t0) / 1000;
  await ctx.close();
  if (!write) return null;
  const raw = join(tmp, readdirSync(tmp).find((f) => f.endsWith(".webm")));
  const skip = (t0 - born) / 1000;

  const mp4 = join(OUT, `${scene.id}.mp4`);
  const args = ["-y", "-v", "error", "-ss", skip.toFixed(3), "-i", raw];
  const voiced = lines.map((l, i) => ({ ...l, at: marks[i] })).filter((l) => l.file);
  for (const l of voiced) args.push("-i", l.file);
  if (voiced.length) {
    const pads = voiced.map((l, i) => `[${i + 1}:a]adelay=${Math.round(l.at * 1000)}:all=1[a${i}]`).join(";");
    const mix = voiced.map((_, i) => `[a${i}]`).join("") + `amix=inputs=${voiced.length}:normalize=0,apad[aout]`;
    args.push("-filter_complex", `${pads};${mix}`, "-map", "0:v", "-map", "[aout]", "-c:a", "aac", "-b:a", "96k", "-ac", "1");
  } else args.push("-an");
  args.push("-t", length.toFixed(3), "-r", "25", "-c:v", "libx264", "-preset", "slow", "-crf", "30", "-pix_fmt", "yuv420p", "-movflags", "+faststart", mp4);
  execFileSync("ffmpeg", args);
  execFileSync("ffmpeg", ["-y", "-v", "error", "-ss", (length * 0.45).toFixed(2), "-i", mp4, "-frames:v", "1", "-q:v", "4", join(OUT, `${scene.id}.jpg`)]);
  for (const lang of ["en", "ar"]) {
    const body = scene.steps.flatMap((st, i) => cues(lang === "en" ? st.say : st.ar, marks[i], lines[i].dur));
    writeFileSync(join(OUT, `${scene.id}.${lang}.vtt`), `WEBVTT\n\n${body.join("\n\n")}\n`);
  }
  console.log(`${scene.id}: ${length.toFixed(1)}s`);
  return { id: scene.id, seconds: Math.round(length), voiced: !silent };
}

const browser = await chromium.launch();
const cookies = await newClinic(browser);
const made = [];
for (const s of scenes) {
  const r = await record(browser, s, cookies, !ONLY?.length || ONLY.includes(s.id));
  if (r) made.push(r);
}
await browser.close();
console.log(JSON.stringify(made));
