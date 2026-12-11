import { en } from "@/content/en";
import { featureCopy } from "@/content/features";
import { specialtyList } from "@/content/specialties";
import { posts } from "@/content/blog";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

/** /llms.txt: a plain summary of the site for AI assistants and answer engines (llmstxt.org format). */
export function GET() {
  const u = (p: string) => `${SITE_URL}${p}`;
  const lines = [
    "# KeClinic",
    "",
    `> ${en.meta.description}`,
    "",
    "KeClinic is Arabic-first clinic management software for Egypt and Saudi Arabia, for every clinic type: dental, pediatrics, OB/GYN, dermatology, aesthetics, physiotherapy, general practice, ophthalmology, nutrition, psychology and polyclinics. Plans start at EGP 299 or SAR 129 a month per clinic (see Pricing). Every page exists in Arabic (at /) and English (at /en); product pages also exist in Russian (at /ru) and German (at /de).",
    "",
    "## Main pages",
    `- [Features](${u("/en/features")}): every module and its status`,
    `- [Pricing](${u("/en/pricing")})`,
    `- [Why KeClinic](${u("/en/why-keclinic")}): compared with paper, Excel and WhatsApp`,
    `- [Specialties](${u("/en/specialties")})`,
    `- [Integrations](${u("/en/integrations")}): Webhooks and API`,
    `- [FAQ](${u("/en/faq")})`,
    `- [Changelog](${u("/en/changelog")})`,
    `- [Egypt](${u("/en/egypt")}) and [Saudi Arabia](${u("/en/saudi")})`,
    "",
    "## Features",
    ...featureCopy("en").map((f) => `- [${f.eyebrow}](${u(`/en/features/${f.id}`)}): ${f.title}`),
    "",
    "## Specialties",
    ...specialtyList.map((s) => `- [${s.en.name}](${u(`/en/specialties/${s.slug}`)}): ${s.en.short}`),
    "",
    "## Blog",
    ...posts.map((p) => `- [${p.en.title}](${u(`/en/blog/${p.slug}`)})`),
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
