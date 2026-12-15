/**
 * Starts the integrations worker (KeChat / KePixel outbox, medicine reminders, no-show confirmations) inside the Node server:
 * one tick a minute, no extra container, so hosting stays on the one small server.
 * Set INTEGRATIONS_WORKER=off to disable (e.g. on a second instance).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.INTEGRATIONS_WORKER === "off") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  const { integrationsTick } = await import("./server/integrations/worker");
  const { rxReminderTick } = await import("./server/rx");
  const { noShowAutoTick } = await import("./server/no-show");
  const { crmAutoTick } = await import("./server/crm-auto");
  // Medicine reminders and no-show confirmations go into the WhatsApp outbox first, then KeChat sends them.
  const run = async () => {
    await rxReminderTick().catch((e) => console.error("[rx] reminder tick failed", e));
    await noShowAutoTick().catch((e) => console.error("[no-show] tick failed", e));
    await crmAutoTick().catch((e) => console.error("[crm] tick failed", e));
    await integrationsTick().catch((e) => console.error("[integrations] tick failed", e));
  };
  setTimeout(run, Math.min(15_000, Number(process.env.INTEGRATIONS_TICK_MS) || 15_000));
  setInterval(run, Number(process.env.INTEGRATIONS_TICK_MS) || 60_000).unref?.();
}
