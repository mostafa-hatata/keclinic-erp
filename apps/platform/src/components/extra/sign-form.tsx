"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { CheckCircle2, Eraser } from "lucide-react";
import type { ActionResult } from "@/server/actions/clinic";

/** Signature pad + name, used for consent forms and treatment plan approval (on a phone or a clinic tablet). */
export function SignForm(props: {
  action: (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;
  token: string;
  defaultName: string;
  canDecline?: boolean;
  l: { name: string; draw: string; clear: string; agree: string; submit: string; decline?: string; declineReason?: string; done: string; declined?: string };
  errors: Record<string, string>;
}) {
  const [state, formAction, pending] = useActionState(props.action, null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [sig, setSig] = useState("");
  const [decision, setDecision] = useState<"accept" | "decline">("accept");
  const drawing = useRef(false);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const ratio = window.devicePixelRatio || 1;
    c.width = c.offsetWidth * ratio;
    c.height = c.offsetHeight * ratio;
    const ctx = c.getContext("2d")!;
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#0f172a";
  }, []);

  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    const ctx = e.currentTarget.getContext("2d")!;
    const p = pos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = e.currentTarget.getContext("2d")!;
    const p = pos(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    setSig(canvas.current?.toDataURL("image/png") ?? "");
  };
  const clear = () => {
    const c = canvas.current;
    if (!c) return;
    c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
    setSig("");
  };

  if (state?.ok) {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-emerald-800">
        <CheckCircle2 className="size-5 shrink-0" />
        {decision === "decline" ? props.l.declined : props.l.done}
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="token" value={props.token} />
      <input type="hidden" name="signature" value={sig} />
      <input type="hidden" name="decision" value={decision} />
      <div>
        <label className="label" htmlFor="name">{props.l.name}</label>
        <input id="name" name="name" className="input" required minLength={2} maxLength={120} defaultValue={props.defaultName} />
      </div>
      {decision === "accept" ? (
        <>
          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="label mb-0">{props.l.draw}</span>
              <button type="button" onClick={clear} className="btn-ghost px-2 py-1 text-xs"><Eraser className="size-3.5" />{props.l.clear}</button>
            </div>
            <canvas
              ref={canvas}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerLeave={up}
              className="h-44 w-full touch-none rounded-xl border-2 border-dashed border-line bg-white"
            />
          </div>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" required className="mt-1" />
            <span>{props.l.agree}</span>
          </label>
        </>
      ) : (
        <div>
          <label className="label" htmlFor="reason">{props.l.declineReason}</label>
          <textarea id="reason" name="reason" className="input" rows={3} maxLength={500} />
        </div>
      )}
      {state && !state.ok && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{props.errors[state.error] ?? props.errors.default}</p>}
      <div className="flex flex-wrap justify-between gap-2">
        {props.canDecline && (
          <button type="button" className="btn-ghost text-red-700" onClick={() => setDecision((d) => (d === "accept" ? "decline" : "accept"))}>
            {decision === "accept" ? props.l.decline : props.l.submit}
          </button>
        )}
        <button className="btn-primary ms-auto" disabled={pending || (decision === "accept" && !sig)}>
          {pending ? "…" : decision === "accept" ? props.l.submit : props.l.decline}
        </button>
      </div>
    </form>
  );
}
