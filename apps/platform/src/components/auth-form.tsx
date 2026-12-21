"use client";
import type { Locale } from "@/lib/locale";
import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Loader2, Lock } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { authDictionaries } from "@/lib/dict-auth";
import type { Dict } from "@/lib/dictionaries";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
    </svg>
  );
}

/** Only allow same-site relative paths as post-login targets (no open redirects). */
function safeNext(next: string | undefined) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

export function AuthForm({
  mode,
  t,
  googleEnabled,
  next,
  onboarding = "/onboarding",
  locale,
  notice,
}: {
  mode: "sign-in" | "sign-up";
  t: Pick<Dict, "auth" | "common">;
  googleEnabled: boolean;
  next?: string;
  /** Where a new account goes first ("/onboarding?as=doctor" from the freelance plan) */
  onboarding?: string;
  locale: Locale;
  /** A short note shown at the top of the form, at its width (e.g. "the screen was locked") */
  notice?: string;
}) {
  const x = authDictionaries[locale];
  const Fwd = locale === "ar" ? ArrowLeft : ArrowRight;
  const [show, setShow] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const target = safeNext(next);

  async function google() {
    setPending(true);
    setError(null);
    // from sign-up, a Google account that already exists lands on a "you already have an account" note
    const fromSignUp = onboarding + (onboarding.includes("?") ? "&" : "?") + "from=signup";
    const { error } = await authClient.signIn.social({ provider: "google", callbackURL: mode === "sign-up" ? fromSignUp : target, newUserCallbackURL: onboarding });
    if (error) {
      setError(error.message ?? t.common.error);
      setPending(false);
    }
  }

  async function submit(form: FormData) {
    setPending(true);
    setError(null);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    const res =
      mode === "sign-in"
        ? await authClient.signIn.email({ email, password, callbackURL: target })
        : await authClient.signUp.email({ email, password, name: String(form.get("name") ?? ""), callbackURL: onboarding });
    if (res.error) {
      setError(res.error.message ?? t.common.error);
      setPending(false);
      return;
    }
    window.location.href = mode === "sign-in" ? target : onboarding;
  }

  const a = t.auth;
  const signIn = mode === "sign-in";
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="w-full max-w-[25rem]"
    >
      {notice && (
        <p role="status" className="mb-6 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm leading-relaxed text-amber-900 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200">
          <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>{notice}</span>
        </p>
      )}
      <h1 className="text-3xl font-bold tracking-tight">{signIn ? a.signInTitle : a.signUpTitle}</h1>
      <p className="mt-2 text-sm text-muted">{signIn ? a.signInSub : a.signUpSub}</p>

      <button type="button" onClick={google} disabled={pending || !googleEnabled} className="btn-outline mt-8 w-full py-3 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        <GoogleIcon />
        {a.google}
      </button>
      {!googleEnabled && <p className="mt-2 text-center text-xs text-muted">{a.googleOff}</p>}

      <div className="my-6 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-line" />
        {a.or}
        <span className="h-px flex-1 bg-line" />
      </div>

      <form action={submit} className="space-y-4">
        {!signIn && (
          <div>
            <label className="label" htmlFor="name">{a.name}</label>
            <input className="input py-3" id="name" name="name" required minLength={2} maxLength={80} autoComplete="name" placeholder={x.namePh} />
          </div>
        )}
        <div>
          <label className="label" htmlFor="email">{a.email}</label>
          <input className="input py-3" id="email" name="email" type="email" required autoComplete="email" dir="ltr" placeholder={x.emailPh} />
        </div>
        <div>
          <label className="label" htmlFor="password">{a.password}</label>
          <div className="relative" dir="ltr">
            <input
              className="input py-3 pe-11"
              id="password"
              name="password"
              type={show ? "text" : "password"}
              required
              minLength={10}
              maxLength={128}
              autoComplete={signIn ? "current-password" : "new-password"}
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              aria-label={show ? x.hidePassword : x.showPassword}
              aria-pressed={show}
              className="absolute inset-y-0 end-0 grid w-11 place-items-center rounded-e-xl text-muted hover:text-ink"
            >
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {!signIn && <p className="mt-1.5 text-xs text-muted">{a.passwordHint}</p>}
        </div>
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">{error}</p>}
        <button className="btn-primary group w-full py-3" disabled={pending}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : null}
          {pending ? t.common.loading : signIn ? a.signIn : a.signUp}
          {!pending && <Fwd className="size-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />}
        </button>
      </form>

      {!signIn && <p className="mt-4 rounded-xl bg-brand-50 px-3.5 py-2.5 text-xs leading-relaxed text-brand-800">{x.next}</p>}

      <p className="mt-8 text-center text-sm text-muted">
        {signIn ? a.noAccount : a.haveAccount}{" "}
        <Link className="font-semibold text-brand-700 hover:underline dark:text-brand-300" href={signIn ? "/sign-up" : "/sign-in"}>
          {signIn ? a.signUp : a.signIn}
        </Link>
      </p>
    </motion.div>
  );
}
