import type { Locale } from "@/lib/locale";
import { AlertTriangle } from "lucide-react";
import type { CareDict } from "@/lib/dict-care";
import { ageOn, daysBetween } from "@/lib/care";
import { todayIn } from "@/lib/time";
import { formatDate, formatNumber } from "@/lib/utils";
import type { loadDocument, loadRx } from "@/server/care";

type Rx = NonNullable<Awaited<ReturnType<typeof loadRx>>>;
type Doc = NonNullable<Awaited<ReturnType<typeof loadDocument>>>;

function Head({ head, doctor, d }: { head: Rx["head"]; doctor: Rx["doctor"]; d: CareDict }) {
  return (
    <header className="flex items-start justify-between gap-4 border-b-2 border-brand-600 pb-4">
      <div>
        <p className="text-xl font-bold text-brand-800">{head.name}</p>
        <p className="text-sm text-muted">{[head.city, head.phone].filter(Boolean).join(" · ")}</p>
      </div>
      {doctor && (
        <div className="text-end">
          <p className="font-semibold">{doctor.name}</p>
          {doctor.title && <p className="text-sm text-muted">{doctor.title}</p>}
        </div>
      )}
      <span className="sr-only">{d.rx.title}</span>
    </header>
  );
}

function Signature({ label }: { label: string }) {
  return (
    <div className="mt-10 flex justify-end">
      <div className="w-56 border-t border-dashed border-zinc-400 pt-2 text-center text-sm text-muted">{label}</div>
    </div>
  );
}

/** `qr`: the pharmacy check code (SVG from uqr) with its caption, e.g. "Prescription no. 12 · scan to check". */
export function RxSheet({ rx, d, locale, qr }: { rx: Rx; d: CareDict; locale: Locale; qr?: { svg: string; caption: string } }) {
  const tz = rx.head.timezone;
  const age = ageOn(rx.patient.birthDate, todayIn(tz));
  const first = rx.lines[0]!;
  const data = (e: Rx["lines"][number]) => e.data as { dose?: string; frequency?: string; duration?: string };
  return (
    <article className="card mx-auto max-w-2xl space-y-5 bg-white p-8 print:border-0 print:p-0">
      <Head head={rx.head} doctor={rx.doctor} d={d} />
      <div className="flex flex-wrap justify-between gap-3 text-sm">
        <p><span className="text-muted">{d.rx.patient}: </span><span className="font-semibold">{rx.patient.fullName}</span>{age !== null && <span className="text-muted"> · {d.rx.age} {formatNumber(age, locale)} {d.rx.years}</span>}</p>
        <p><span className="text-muted">{d.rx.date}: </span>{formatDate(first.occurredAt, tz, locale)}</p>
      </div>
      {rx.allergies.length > 0 && (
        <p className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 print:border print:border-red-300">
          <AlertTriangle className="size-4" />{d.rx.allergiesLine}: {rx.allergies.join("، ")}
        </p>
      )}
      <p className="font-serif text-4xl font-bold italic text-brand-700" dir="ltr">℞</p>
      <ol className="space-y-4">
        {rx.lines.map((l, i) => (
          <li key={l.id} className="flex gap-3">
            <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-bold text-brand-700 tabular-nums">{formatNumber(i + 1, locale)}</span>
            <div>
              <p className="text-lg font-semibold" dir="auto">{l.title}</p>
              <p className="text-sm text-ink/80">{[data(l).dose, data(l).frequency, data(l).duration].filter(Boolean).join(" · ")}</p>
            </div>
          </li>
        ))}
      </ol>
      {first.notes && <p className="whitespace-pre-line rounded-lg bg-zinc-50 p-3 text-sm">{first.notes}</p>}
      {first.nextDueOn && <p className="text-sm"><span className="text-muted">{d.rx.followUp}: </span><span className="font-semibold">{formatDate(first.nextDueOn, tz, locale)}</span></p>}
      {qr ? (
        <div className="flex items-end justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-24 shrink-0 rounded-lg border border-line bg-white p-1 [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: qr.svg }} />
            <p className="max-w-40 whitespace-pre-line text-xs text-muted">{qr.caption}</p>
          </div>
          <Signature label={d.rx.signature} />
        </div>
      ) : (
        <Signature label={d.rx.signature} />
      )}
    </article>
  );
}

export function DocSheet({ data, d, locale }: { data: Doc; d: CareDict; locale: Locale }) {
  const { doc, patient, head, doctor } = data;
  const tz = head.timezone;
  const fd = (x: string | Date) => formatDate(x, tz, locale);
  const age = ageOn(patient.birthDate, todayIn(tz));
  return (
    <article className="card relative mx-auto max-w-2xl space-y-5 overflow-hidden bg-white p-8 print:border-0 print:p-0">
      {doc.voidedAt && <p className="absolute inset-0 grid place-items-center text-7xl font-black text-red-500/20 -rotate-12">{d.docs.voided}</p>}
      <Head head={head} doctor={doctor} d={d} />
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-xl font-bold">{d.docs.kinds[doc.kind]}</h1>
        <p className="text-sm text-muted">{d.docs.number} {formatNumber(doc.number, locale)} · {fd(doc.createdAt)}</p>
      </div>
      <p className="text-sm"><span className="text-muted">{d.rx.patient}: </span><span className="font-semibold">{patient.fullName}</span>{age !== null && <span className="text-muted"> · {d.rx.age} {formatNumber(age, locale)} {d.rx.years}</span>}</p>
      {doc.kind === "sick_leave" && doc.fromDate && doc.toDate && (
        <p className="leading-8">{d.docs.sickText(patient.fullName, d.timeOff.days(daysBetween(doc.fromDate, doc.toDate)), fd(doc.fromDate), fd(doc.toDate))}</p>
      )}
      {doc.kind === "report" && <p className="font-semibold">{d.docs.reportIntro(patient.fullName)}</p>}
      {doc.kind === "referral" && doc.referTo && <p className="font-semibold">{d.docs.referralIntro(doc.referTo)}</p>}
      {doc.diagnosis && <p><span className="text-muted">{d.docs.diagnosis}: </span><span className="font-medium">{doc.diagnosis}</span></p>}
      {doc.body && <p className="whitespace-pre-line leading-8">{doc.body}</p>}
      {doc.kind === "referral" && <p>{d.docs.referralOutro}</p>}
      {doc.kind === "sick_leave" && <p className="text-sm text-muted">{d.docs.disclaimer}</p>}
      <Signature label={`${d.docs.issuedBy}${doctor ? ` · ${doctor.name}` : ""}`} />
    </article>
  );
}
