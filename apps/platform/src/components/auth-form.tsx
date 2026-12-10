"use client";
import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { authClient } from "@/lib/auth-client";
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
}: {
  mode: "sign-in" | "sign-up";
  t: Pick<Dict, "auth" | "common">;
  googleEnabled: boolean;
  next?: string;
  /** Where a new account goes first ("/onboarding?as=doctor" from the freelance plan) */
  onboarding?: string;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const target = safeNext(next);

  async function google() {
    setPending(true);
    setError(null);
    const { error } = await authClient.signIn.social({ provider: "google", callbackURL: target, newUserCallbackURL: onboarding });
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
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="card w-full max-w-md p-8"
    >
      <h1 className="text-2xl font-bold">{mode === "sign-in" ? a.signInTitle : a.signUpTitle}</h1>
      <p className="mt-1 text-sm text-muted">{mode === "sign-in" ? a.signInSub : a.signUpSub}</p>

      <button type="button" onClick={google} disabled={pending || !googleEnabled} className="btn-outline mt-6 w-full py-3">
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
        {mode === "sign-up" && (
          <div>
            <label className="label" htmlFor="name">{a.name}</label>
            <input className="input" id="name" name="name" required minLength={2} maxLength={80} autoComplete="name" />
          </div>
        )}
        <div>
          <label className="label" htmlFor="email">{a.email}</label>
          <input className="input" id="email" name="email" type="email" required autoComplete="email" dir="ltr" />
        </div>
        <div>
          <label className="label" htmlFor="password">{a.password}</label>
          <input
            className="input"
            id="password"
            name="password"
            type="password"
            required
            minLength={10}
            maxLength={128}
            autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
            dir="ltr"
          />
          {mode === "sign-up" && <p className="mt-1 text-xs text-muted">{a.passwordHint}</p>}
        </div>
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button className="btn-primary w-full py-3" disabled={pending}>
          {pending ? t.common.loading : mode === "sign-in" ? a.signIn : a.signUp}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        {mode === "sign-in" ? a.noAccount : a.haveAccount}{" "}
        <Link className="font-semibold text-brand-700 hover:underline" href={mode === "sign-in" ? "/sign-up" : "/sign-in"}>
          {mode === "sign-in" ? a.signUp : a.signIn}
        </Link>
      </p>
    </motion.div>
  );
}
