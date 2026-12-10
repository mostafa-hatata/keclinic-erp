"use client";
import { LogOut } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export function SignOutButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="btn-ghost w-full justify-start px-3 text-xs"
      onClick={async () => {
        await authClient.signOut();
        window.location.href = "/sign-in";
      }}
    >
      <LogOut className="size-4" aria-hidden />
      {label}
    </button>
  );
}
