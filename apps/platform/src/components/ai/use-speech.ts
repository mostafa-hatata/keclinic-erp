"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Speech to text in the browser (Web Speech API: Chrome, Edge, Safari). It costs nothing, so
 * voice notes and voice questions only pay for the text step. Firefox has no support; people
 * there type instead.
 */

type Rec = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function ctor(): (new () => Rec) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Speech language for the UI language and the clinic's country. */
export function speechLang(locale: string, country: string) {
  if (locale === "ar") return country === "SA" ? "ar-SA" : "ar-EG";
  return { en: "en-US", ru: "ru-RU", de: "de-DE" }[locale] ?? "en-US";
}

export function useSpeech(lang: string, onFinal: (text: string) => void) {
  const [supported, setSupported] = useState(true);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<"denied" | "unsupported" | null>(null);
  const rec = useRef<Rec | null>(null);
  const want = useRef(false);
  const final = useRef(onFinal);
  final.current = onFinal;

  useEffect(() => setSupported(!!ctor()), []);

  const stop = useCallback(() => {
    want.current = false;
    rec.current?.stop();
    setListening(false);
    setInterim("");
  }, []);

  const start = useCallback(() => {
    const C = ctor();
    if (!C) {
      setError("unsupported");
      return;
    }
    setError(null);
    const r = new C();
    r.lang = lang;
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      let live = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i]!;
        if (res.isFinal) final.current(res[0].transcript.trim());
        else live += res[0].transcript;
      }
      setInterim(live);
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        setError("denied");
        want.current = false;
      }
    };
    // Browsers stop after a pause; keep going until the person presses stop.
    r.onend = () => {
      if (want.current) {
        try {
          r.start();
          return;
        } catch {
          /* fall through */
        }
      }
      setListening(false);
      setInterim("");
    };
    rec.current = r;
    want.current = true;
    r.start();
    setListening(true);
  }, [lang]);

  useEffect(() => () => { want.current = false; rec.current?.stop(); }, []);

  return { supported, listening, interim, error, start, stop };
}
