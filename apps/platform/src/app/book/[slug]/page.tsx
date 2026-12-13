import { intlTag } from "@/lib/locale";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, Check, Clock, MapPin, MessageCircle, Stethoscope, UserRound } from "lucide-react";
import { PublicShell } from "@/components/public-shell";
import { getI18n } from "@/lib/i18n";
import { addDays, isDateString, todayIn } from "@/lib/time";
import { cn, formatMoney } from "@/lib/utils";
import { bookOnline } from "@/server/actions/public";
import { bookableWorkplaces, daySlots, onlineDoctors, onlineServices, publicClinic } from "@/server/booking";
import { freelanceDict } from "@/lib/dict-freelance";
import { waLink } from "@/lib/freelance";
import { accountDict } from "@/lib/dict-account";
import { hoursLines } from "@/lib/clinic-profile";
import { BookForm } from "./book-form";
import { PackageForm } from "./package-form";
import { paymentsDict } from "@/lib/dict-payments";
import { buyPackageOnline } from "@/server/actions/payments";
import { activeProviders, bookingDeposit, paymentRules } from "@/server/payments/accounts";
import type { Country } from "@/lib/payments";
import { onlinePackages } from "@/server/booking";

export const metadata = { title: "Book", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type SP = { s?: string; d?: string; date?: string; t?: string; w?: string; via?: string };

export default async function BookPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<SP> }) {
  const [{ slug }, sp, { t, m, f, locale }] = await Promise.all([params, searchParams, getI18n()]);
  const clinic = await publicClinic(slug);
  if (!clinic) notFound();
  const b = f.booking;
  const wa = clinic.settings.kind === "solo" ? waLink(clinic.settings.phone) : null;
  const shell = (children: React.ReactNode) => (
    <PublicShell clinic={clinic.name} langLabel={t.common.language} footer={b.poweredBy}>
      {wa && (
        <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-outline w-fit gap-2 border-emerald-300 text-emerald-700">
          <MessageCircle className="size-4" />
          {freelanceDict[locale === "ar" ? "ar" : "en"].public.whatsapp}
        </a>
      )}
      {children}
    </PublicShell>
  );
  if (!clinic.open) {
    return shell(
      <section className="card p-8 text-center">
        <p className="text-lg font-semibold">{b.closedTitle}</p>
        <p className="mt-1 text-muted">{b.closedHint}</p>
        {clinic.settings.phone && <a href={`tel:${clinic.settings.phone}`} className="btn-primary mt-4" dir="ltr">{clinic.settings.phone}</a>}
      </section>,
    );
  }

  const tz = clinic.settings.timezone;
  const cur = clinic.settings.currency;
  const solo = clinic.settings.kind === "solo";
  const [services, doctors, where] = await Promise.all([
    onlineServices(clinic.id),
    onlineDoctors(clinic.id),
    solo ? bookableWorkplaces(clinic.id) : Promise.resolve({ places: [], ownHasHours: true }),
  ]);
  const fd = freelanceDict[locale];
  // came from the KeClinic patient directory: the booking is counted as the directory's
  const via = sp.via === "directory" ? "directory" : undefined;
  // solo practices: where the visit is (their own place = "home", or one of the outside places they work at)
  const placeOpts = [...(where.ownHasHours || where.places.length === 0 ? [{ id: "home", name: clinic.name, address: clinic.settings.city }] : []), ...where.places];
  const placeParam = placeOpts.some((p) => p.id === sp.w) ? sp.w : placeOpts.length === 1 ? placeOpts[0]!.id : undefined;
  const workplace = !solo || where.places.length === 0 ? undefined : placeParam === "home" ? null : placeParam;
  const service = services.find((s) => s.id === sp.s);
  const doctorParam = sp.d === "any" || doctors.some((d) => d.id === sp.d) ? sp.d : doctors.length === 1 ? doctors[0]!.id : undefined;
  const today = todayIn(tz);
  const date = isDateString(sp.date) && sp.date >= today && sp.date <= addDays(today, 30) ? sp.date : today;
  const qs = (patch: Partial<SP>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ s: sp.s, w: placeParam, d: doctorParam, date, t: sp.t, via, ...patch })) if (v) p.set(k, v);
    return `?${p.toString()}`;
  };
  const svcName = (s: (typeof services)[number]) => (locale === "ar" ? s.nameAr : s.nameEn);
  const dfmt = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(intlTag(locale), { ...o, timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));
  const timeLabel = (min: number) => new Intl.DateTimeFormat(intlTag(locale), { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(new Date(Date.UTC(2000, 0, 1, Math.floor(min / 60), min % 60)));

  const Step = ({ n, title, done, change }: { n: number; title: string; done?: string; change?: string }) => (
    <div className="flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 font-semibold">
        <span className={cn("grid size-7 place-items-center rounded-full text-xs font-bold", done ? "bg-emerald-500 text-white" : "bg-brand-600 text-white")}>{done ? <Check className="size-4" /> : n}</span>
        {title}
        {done && <span className="font-normal text-muted">· {done}</span>}
      </h2>
      {change && <Link href={change} className="text-xs text-brand-700 hover:underline">{b.change}</Link>}
    </div>
  );

  // the clinic's own details (clinic page): about, address, map and opening hours
  const prof = clinic.settings.profile ?? {};
  const ad = accountDict[locale];
  const lines = prof.hours && Object.keys(prof.hours).length ? hoursLines(prof.hours, ad.days, locale, ad.clinic.closed) : [];
  const info =
    prof.about || prof.address || lines.length ? (
      <section className="card space-y-3 p-5 text-sm">
        {prof.about && <p className="text-muted">{prof.about}</p>}
        {(prof.address || prof.mapsUrl) && (
          <p className="flex items-start gap-2">
            <MapPin className="mt-0.5 size-4 shrink-0 text-brand-600" />
            <span>
              {prof.address}
              {prof.mapsUrl && <a href={prof.mapsUrl} target="_blank" rel="noopener noreferrer" className="ms-2 text-brand-700 hover:underline">{ad.clinic.map}</a>}
            </span>
          </p>
        )}
        {lines.length > 0 && (
          <div className="flex items-start gap-2">
            <Clock className="mt-0.5 size-4 shrink-0 text-brand-600" />
            <ul className="space-y-0.5">{lines.map((l) => <li key={l.days}><span className="font-medium">{l.days}</span>: <span className="text-muted">{l.text}</span></li>)}</ul>
          </div>
        )}
      </section>
    ) : null;

  const pd = paymentsDict[locale];
  // step 1: service
  if (!service) {
    const rules = await paymentRules(clinic.id);
    const pkgs = rules.sellPackagesOnline && (await activeProviders(clinic.id, clinic.settings.country as Country)).length ? await onlinePackages(clinic.id) : [];
    return shell(
      <>
        <h1 className="text-2xl font-bold">{b.title}</h1>
        {info}
        {pkgs.length > 0 && (
          <section className="card space-y-3 p-5">
            <h2 className="font-semibold">{pd.booking.packages}</h2>
            <ul className="space-y-3">
              {pkgs.map((p) => (
                <li key={p.id} className="space-y-2 rounded-xl border border-line bg-white p-3">
                  <p className="flex items-center justify-between gap-3">
                    <span className="font-medium">{p.name}</span>
                    <span className="text-end text-sm"><b>{formatMoney(p.price, cur, locale)}</b><br /><span className="text-xs text-muted">{pd.booking.sessions(p.sessions)}</span></span>
                  </p>
                  <PackageForm action={buyPackageOnline} slug={slug} packageId={p.id} l={{ name: pd.booking.name, phone: pd.booking.phone, buy: pd.booking.buy }} errors={pd.errors} />
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="card space-y-3 p-5">
          <Step n={1} title={b.step1} />
          <ul className="grid gap-2 sm:grid-cols-2">
            {services.map((s) => (
              <li key={s.id}>
                <Link href={qs({ s: s.id, t: undefined })} className="flex h-full items-center justify-between gap-3 rounded-xl border border-line bg-white p-3 transition hover:border-brand-400 hover:bg-brand-50/50">
                  <span className="flex items-center gap-2"><Stethoscope className="size-4 text-brand-600" /><span className="font-medium">{svcName(s)}</span></span>
                  <span className="text-end text-xs text-muted">{b.minutes(s.duration)}{Number(s.price) > 0 && <><br />{formatMoney(s.price, cur, locale)}</>}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </>,
    );
  }

  const doneService = svcName(service);
  const donePlace = placeOpts.find((p) => p.id === placeParam)?.name;
  // solo practice with outside places: where
  if (solo && placeOpts.length > 1 && !placeParam) {
    return shell(
      <>
        <h1 className="text-2xl font-bold">{b.title}</h1>
        <section className="card p-5"><Step n={1} title={b.step1} done={doneService} change={qs({ s: undefined, w: undefined, t: undefined })} /></section>
        <section className="card space-y-3 p-5">
          <Step n={2} title={fd.public.where} />
          <ul className="grid gap-2 sm:grid-cols-2">
            {placeOpts.map((p) => (
              <li key={p.id}>
                <Link href={qs({ w: p.id, t: undefined })} className="flex items-center gap-2 rounded-xl border border-line bg-white p-3 transition hover:border-brand-400 hover:bg-brand-50/50">
                  <MapPin className="size-4 text-brand-600" />
                  <span><span className="block font-medium">{p.name}</span>{p.address && <span className="block text-xs text-muted">{p.address}</span>}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </>,
    );
  }
  // step 2: doctor
  if (!doctorParam) {
    return shell(
      <>
        <h1 className="text-2xl font-bold">{b.title}</h1>
        <section className="card p-5"><Step n={1} title={b.step1} done={doneService} change={qs({ s: undefined, d: undefined, t: undefined })} /></section>
        <section className="card space-y-3 p-5">
          <Step n={2} title={b.step2} />
          <ul className="grid gap-2 sm:grid-cols-2">
            {[{ id: "any", name: b.anyDoctor, title: null as string | null }, ...doctors].map((d) => (
              <li key={d.id}>
                <Link href={qs({ d: d.id, t: undefined })} className="flex items-center gap-2 rounded-xl border border-line bg-white p-3 transition hover:border-brand-400 hover:bg-brand-50/50">
                  <UserRound className="size-4 text-brand-600" />
                  <span><span className="block font-medium">{d.name}</span>{d.title && <span className="block text-xs text-muted">{d.title}</span>}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </>,
    );
  }

  const doctorIds = doctorParam === "any" ? doctors.map((d) => d.id) : [doctorParam];
  const slots = await daySlots(clinic.id, tz, date, service.duration, doctorIds, undefined, workplace);
  const merged = [...new Set([...slots.values()].flat())].sort((a, z) => a - z);
  const doneDoctor = doctorParam === "any" ? b.anyDoctor : doctors.find((d) => d.id === doctorParam)?.name;
  const minute = sp.t !== undefined && /^\d+$/.test(sp.t) && merged.includes(Number(sp.t)) ? Number(sp.t) : null;
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  const deposit = minute === null ? 0 : await bookingDeposit(clinic.id, clinic.settings.country as Country, Number(service.price));

  return shell(
    <>
      <h1 className="text-2xl font-bold">{b.title}</h1>
      <section className="card space-y-3 p-5">
        <Step n={1} title={b.step1} done={doneService} change={qs({ s: undefined, d: undefined, t: undefined })} />
        {solo && placeOpts.length > 1 && <Step n={2} title={fd.public.where} done={donePlace} change={qs({ w: undefined, t: undefined })} />}
        {doctors.length > 1 && <Step n={2} title={b.step2} done={doneDoctor} change={qs({ d: undefined, t: undefined })} />}
      </section>

      {minute === null ? (
        <section className="card space-y-4 p-5">
          <Step n={3} title={b.step3} />
          <div className="flex gap-2 overflow-x-auto pb-1">
            {days.map((d) => (
              <Link key={d} href={qs({ date: d, t: undefined })} className={cn("flex min-w-16 flex-col items-center rounded-xl border px-3 py-2 text-sm", d === date ? "border-brand-500 bg-brand-600 text-white" : "border-line bg-white hover:bg-brand-50")}>
                <span className="text-xs opacity-80">{dfmt(d, { weekday: "short" })}</span>
                <span className="text-lg font-bold">{dfmt(d, { day: "numeric" })}</span>
              </Link>
            ))}
          </div>
          {merged.length === 0 ? (
            <p className="rounded-xl bg-zinc-50 p-4 text-center text-sm text-muted">{b.noSlots}</p>
          ) : (
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {merged.map((s) => (
                <li key={s}>
                  <Link href={qs({ t: String(s) })} className="block rounded-lg border border-line bg-white py-2 text-center text-sm font-medium tabular-nums hover:border-brand-400 hover:bg-brand-50">{timeLabel(s)}</Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <>
          <section className="card p-5">
            <Step n={3} title={b.step3} done={`${dfmt(date, { weekday: "long", day: "numeric", month: "long" })} · ${timeLabel(minute)}`} change={qs({ t: undefined })} />
          </section>
          <section className="card space-y-4 p-5">
            <Step n={4} title={b.step4} />
            <div className="flex flex-wrap gap-3 rounded-xl bg-brand-50/60 p-3 text-sm">
              <span className="flex items-center gap-1.5"><Stethoscope className="size-4" />{doneService}</span>
              <span className="flex items-center gap-1.5"><CalendarDays className="size-4" />{dfmt(date, { weekday: "short", day: "numeric", month: "short" })}</span>
              <span className="flex items-center gap-1.5"><Clock className="size-4" />{timeLabel(minute)}</span>
              {solo && donePlace && <span className="flex items-center gap-1.5"><MapPin className="size-4" />{donePlace}</span>}
              {Number(service.price) > 0 && <span>{b.price}: {formatMoney(service.price, cur, locale)}</span>}
            </div>
            {deposit > 0 && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">{pd.booking.deposit(formatMoney(deposit, cur, locale))}</p>}
            <BookForm
              action={bookOnline}
              hidden={{ slug, serviceId: service.id, doctor: doctorParam, date, minute: String(minute), where: placeParam ?? "", via: via ?? "" }}
              errors={{ ...m.errors, ...f.errors }}
              l={{ name: b.name, phone: b.phone, notes: b.notes, confirm: b.confirm, privacy: b.privacy }}
            />
          </section>
        </>
      )}
    </>,
  );
}
