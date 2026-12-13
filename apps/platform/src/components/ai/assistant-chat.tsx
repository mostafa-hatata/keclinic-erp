"use client";
import { Fragment, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Bot, RotateCcw, Send, User, Volume2 } from "lucide-react";
import { aiDict } from "@/lib/dict-ai";
import type { Locale } from "@/lib/locale";
import { cn } from "@/lib/utils";
import { askAssistant } from "@/server/actions/ai-assistant";
import { MicButton } from "./mic-button";
import { speechLang, useSpeech } from "./use-speech";

type Msg = { role: "user" | "assistant"; text: string; names?: Record<string, string>; error?: boolean };
const KEY = "kc-assistant-chat";

/** Bold, bullets and patient links ([[pat_id]] → the patient's name). Nothing else is rendered as markup. */
function Rich({ text, names }: { text: string; names: Record<string, string> }) {
  const inline = (s: string, k: string) =>
    s.split(/(\[\[pat_[A-Za-z0-9_-]+\]\]|\*\*[^*]+\*\*)/g).map((part, i) => {
      const pat = /^\[\[(pat_[A-Za-z0-9_-]+)\]\]$/.exec(part);
      if (pat) {
        const name = names[pat[1]!];
        return name ? <Link key={`${k}${i}`} href={`/patients/${pat[1]}`} className="font-medium text-brand-700 underline decoration-brand-200 underline-offset-2 hover:decoration-brand-600">{name}</Link> : <span key={`${k}${i}`}>—</span>;
      }
      if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={`${k}${i}`}>{part.slice(2, -2)}</strong>;
      return <Fragment key={`${k}${i}`}>{part}</Fragment>;
    });
  const lines = text.split("\n");
  const out: React.ReactNode[] = [];
  let list: React.ReactNode[] = [];
  const flush = () => {
    if (list.length) out.push(<ul key={`u${out.length}`} className="my-1.5 list-disc space-y-1 ps-5">{list}</ul>);
    list = [];
  };
  lines.forEach((l, i) => {
    const b = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/.exec(l);
    if (b) list.push(<li key={i}>{inline(b[1]!, `l${i}`)}</li>);
    else {
      flush();
      const h = /^#{1,4}\s+(.*)$/.exec(l);
      if (h) out.push(<p key={i} className="mt-2 font-semibold">{inline(h[1]!, `h${i}`)}</p>);
      else if (l.trim()) out.push(<p key={i} className="my-1">{inline(l, `p${i}`)}</p>);
    }
  });
  flush();
  return <>{out}</>;
}

export function AssistantChat({
  locale,
  country,
  suggestions,
  compact,
  page,
  intro,
  pending,
  onPendingUsed,
}: {
  locale: Locale;
  country: string;
  suggestions: string[];
  /** The small version that lives in the floating dock. */
  compact?: boolean;
  /** The page the person is on, so "this patient" and "this page" make sense. */
  page?: string;
  /** Shown above the suggestions when the chat is empty (the dock's tips). */
  intro?: React.ReactNode;
  /** A question to ask right away (from a tip's "Ask"). */
  pending?: string | null;
  onPendingUsed?: () => void;
}) {
  const d = aiDict[locale];
  const c = d.chat;
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, start] = useTransition();
  const end = useRef<HTMLDivElement>(null);
  const lang = speechLang(locale, country);
  const speech = useSpeech(lang, (s) => setInput((x) => (x ? `${x} ${s}` : s)));

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(KEY);
      if (saved) setMsgs(JSON.parse(saved));
    } catch {
      /* ignore */
    }
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(msgs.slice(-20)));
    } catch {
      /* ignore */
    }
    end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [msgs, busy]);

  const ask = (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    speech.stop();
    const next: Msg[] = [...msgs, { role: "user", text: question }];
    setMsgs(next);
    setInput("");
    start(async () => {
      const history = next.filter((m) => !m.error).map(({ role, text }) => ({ role, text }));
      const res = await askAssistant(history, page);
      setMsgs((m) => [...m, res.ok ? { role: "assistant", text: res.answer, names: res.names } : { role: "assistant", text: d.errors[res.error] ?? d.errors.default!, error: true }]);
    });
  };

  useEffect(() => {
    if (!pending) return;
    onPendingUsed?.();
    ask(pending);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  const speak = (m: Msg) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    const plain = m.text.replace(/\[\[(pat_[A-Za-z0-9_-]+)\]\]/g, (_, id: string) => m.names?.[id] ?? "").replace(/[*#]/g, "");
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(plain);
    u.lang = lang;
    window.speechSynthesis.speak(u);
  };

  return (
    <section className={cn("flex flex-col overflow-hidden", compact ? "h-full min-h-0" : "card min-h-[28rem]")}>
      <div className={cn("flex items-center justify-between gap-3 border-b border-line", compact ? "px-4 py-2" : "px-5 py-3")}>
        {!compact && <h2 className="flex items-center gap-2 font-semibold"><Bot className="size-4.5 text-violet-600" />{c.title}</h2>}
        {compact && <span className="text-xs text-muted">{msgs.length ? "" : c.title}</span>}
        {msgs.length > 0 && (
          <button type="button" className="btn-ghost text-xs" onClick={() => setMsgs([])} disabled={busy}><RotateCcw className="size-3.5" />{c.clear}</button>
        )}
      </div>

      <div className={cn("flex-1 space-y-4 overflow-y-auto", compact ? "min-h-0 px-4 py-3" : "px-5 py-4")} aria-live="polite">
        {msgs.length === 0 && intro}
        {msgs.length === 0 && (
          <div className="flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <button key={s} type="button" onClick={() => ask(s)} className={cn("rounded-full border border-violet-200 bg-violet-50/60 px-3 py-1.5 text-start text-violet-900 transition hover:bg-violet-100", compact ? "text-xs" : "text-sm")}>{s}</button>
            ))}
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={cn("flex gap-3", m.role === "user" && "flex-row-reverse")}>
            <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", m.role === "user" ? "bg-brand-100 text-brand-700" : "bg-violet-100 text-violet-700")}>
              {m.role === "user" ? <User className="size-4" /> : <Bot className="size-4" />}
            </span>
            <div className={cn("max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-6", m.role === "user" ? "bg-brand-600 text-white" : m.error ? "bg-red-50 text-red-800" : "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100")}>
              {m.role === "user" ? m.text : <Rich text={m.text} names={m.names ?? {}} />}
              {m.role === "assistant" && !m.error && (
                <button type="button" onClick={() => speak(m)} className="mt-1 flex items-center gap-1 text-xs text-muted hover:text-violet-700"><Volume2 className="size-3.5" />{c.listen}</button>
              )}
            </div>
          </div>
        ))}
        {busy && <p className="flex items-center gap-2 text-sm text-violet-700"><Bot className="size-4 animate-pulse" />{c.thinking}</p>}
        <div ref={end} />
      </div>

      <form
        className="border-t border-line p-3"
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
      >
        <div className="flex items-end gap-2">
          {speech.supported && <MicButton listening={speech.listening} onStart={speech.start} onStop={speech.stop} labels={{ start: d.mic.start, stop: d.mic.stop }} disabled={busy} />}
          <textarea
            className="input min-h-10 flex-1 resize-none py-2"
            rows={1}
            value={speech.interim ? `${input} ${speech.interim}`.trim() : input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                ask(input);
              }
            }}
            placeholder={c.placeholder}
            maxLength={1000}
            aria-label={c.title}
          />
          <button className="btn-primary h-10" disabled={busy || !input.trim()} aria-label={c.send}><Send className="size-4 rtl:-scale-x-100" />{!compact && c.send}</button>
        </div>
        {speech.error && <p className="mt-1 text-xs text-amber-700">{speech.error === "denied" ? d.mic.denied : d.mic.unsupported}</p>}
        {!compact && <p className="mt-1.5 text-[11px] text-muted">{c.hint}</p>}
      </form>
    </section>
  );
}
