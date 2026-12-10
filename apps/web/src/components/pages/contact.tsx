"use client";
import { useState } from "react";
import { CalendarDays, Globe2, MessageCircle, Send } from "lucide-react";
import type { Dict } from "@/content/ar";
import { getDict } from "@/content";
import type { Locale } from "@/lib/site";
import { DEMO_URL, waLink } from "@/lib/site";
import { BlurFade } from "@/components/magic/blur-fade";
import { BorderBeam } from "@/components/magic/border-beam";
import { SpotlightCard } from "@/components/magic/spotlight-card";
import { otherClinics, specialtyList } from "@/content/specialties";

export function ContactBody({ l }: { l: Locale }) {
  const d = getDict(l);
  const c = d.contact;
  const [f, setF] = useState<Record<string, string>>({});
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((x) => ({ ...x, [k]: e.target.value }));
  const field = "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm outline-none transition placeholder:text-black/30 focus:border-brand-400 focus:ring-4 focus:ring-brand-100";
  const specs = [...specialtyList.map((s) => s[l].name), ...otherClinics[l]];
  return (
    <section className="container-x -mt-12 grid gap-6 pb-24 lg:grid-cols-[1.3fr_1fr]">
      <BlurFade>
        <form
          className="card relative overflow-hidden p-6 sm:p-8"
          onSubmit={(e) => {
            e.preventDefault();
            window.open(waLink(c.form.template(f)), "_blank", "noopener");
          }}
        >
          <BorderBeam size={200} duration={12} />
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm"><span className="mb-1.5 block font-medium">{c.form.name}</span><input required className={field} onChange={set("name")} autoComplete="name" /></label>
            <label className="block text-sm"><span className="mb-1.5 block font-medium">{c.form.clinic}</span><input required className={field} onChange={set("clinic")} autoComplete="organization" /></label>
            <label className="block text-sm"><span className="mb-1.5 block font-medium">{c.form.city}</span><input className={field} onChange={set("city")} autoComplete="address-level2" /></label>
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium">{c.form.specialty}</span>
              <select className={field} onChange={set("specialty")} defaultValue="">
                <option value="" disabled>—</option>
                {specs.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label className="block text-sm"><span className="mb-1.5 block font-medium">{c.form.doctors}</span><input type="number" min={1} inputMode="numeric" className={field} onChange={set("doctors")} /></label>
            <label className="block text-sm sm:col-span-2"><span className="mb-1.5 block font-medium">{c.form.message}</span><textarea rows={3} className={field} onChange={set("message")} /></label>
          </div>
          <button type="submit" className="btn mt-6 w-full bg-[#25d366] text-white shadow-lg shadow-emerald-600/20 hover:bg-[#1fb757]">
            <Send className="size-4 rtl:-scale-x-100" />
            {c.form.send}
          </button>
        </form>
      </BlurFade>
      <div className="grid gap-4">
        {[
          { icon: CalendarDays, data: c.demo, href: DEMO_URL, tone: "bg-brand-50 text-brand-700" },
          { icon: MessageCircle, data: c.wa, href: waLink(d.common.waHello), tone: "bg-emerald-50 text-emerald-700" },
          { icon: Globe2, data: c.company, href: "https://kefamily.online", tone: "bg-violet-50 text-violet-700" },
        ].map((x, i) => (
          <BlurFade key={x.data.title} delay={0.05 + i * 0.05}>
            <a href={x.href} target="_blank" rel="noopener" className="block h-full">
              <SpotlightCard className="flex h-full items-start gap-4 p-6">
                <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${x.tone}`}><x.icon className="size-5" /></span>
                <span>
                  <span className="block font-semibold">{x.data.title}</span>
                  <span className="mt-1 block text-sm text-muted">{x.data.body}</span>
                  <span className="mt-3 inline-block text-sm font-semibold text-brand-700">{x.data.cta} {d.dir === "rtl" ? "←" : "→"}</span>
                </span>
              </SpotlightCard>
            </a>
          </BlurFade>
        ))}
      </div>
    </section>
  );
}
