"use client";
import { Mic, Square } from "lucide-react";
import { cn } from "@/lib/utils";

export function MicButton({ listening, onStart, onStop, labels, size = "md", disabled }: { listening: boolean; onStart: () => void; onStop: () => void; labels: { start: string; stop: string }; size?: "md" | "lg"; disabled?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={listening ? onStop : onStart}
      aria-pressed={listening}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-medium transition disabled:opacity-50",
        size === "lg" ? "h-14 px-6 text-base" : "h-10 px-4 text-sm",
        listening ? "bg-red-600 text-white hover:bg-red-700" : "bg-violet-600 text-white hover:bg-violet-700",
      )}
    >
      {listening && <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-red-500/40" />}
      {listening ? <Square className="relative size-4" /> : <Mic className={size === "lg" ? "size-5" : "size-4"} />}
      <span className="relative">{listening ? labels.stop : labels.start}</span>
    </button>
  );
}
