"use client";
import { useState } from "react";
import { LockKeyhole } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { LogoMark } from "@/components/logo";

/** Shown on the admin host to a signed-in person who isn't allowed in. */
export function NoAccess({ title, body, google, other, adminUrl }: { title: string; body: string; google: string; other: string; adminUrl: string }) {
  const [pending, setPending] = useState(false);
  return (
    <div className="grid min-h-dvh place-items-center bg-night p-6">
      <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center text-white">
        <LogoMark className="mx-auto size-10" />
        <span className="mx-auto mt-6 grid size-12 place-items-center rounded-2xl bg-white/10"><LockKeyhole className="size-5 text-brand-300" /></span>
        <h1 className="mt-4 text-xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-white/60">{body}</p>
        <button
          type="button"
          disabled={pending}
          onClick={async () => {
            setPending(true);
            // A different Google account: sign out first so the account picker shows.
            await authClient.signOut();
            await authClient.signIn.social({ provider: "google", callbackURL: adminUrl, newUserCallbackURL: adminUrl });
          }}
          className="btn-primary mt-6 w-full"
        >
          {google}
        </button>
        <button
          type="button"
          onClick={async () => {
            await authClient.signOut();
            window.location.href = "/sign-in";
          }}
          className="mt-2 w-full rounded-xl px-4 py-2.5 text-sm font-medium text-white/60 hover:bg-white/5 hover:text-white"
        >
          {other}
        </button>
      </div>
    </div>
  );
}
