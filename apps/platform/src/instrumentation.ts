/**
 * Starts the integrations worker (KeChat / KePixel outbox) inside the Node server:
 * one tick a minute, no extra container, so hosting stays on the one small server.
 * Set INTEGRATIONS_WORKER=off to disable (e.g. on a second instance).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.INTEGRATIONS_WORKER === "off") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  const { integrationsTick } = await import("./server/integrations/worker");
  const run = () => integrationsTick().catch((e) => console.error("[integrations] tick failed", e));
  setTimeout(run, Math.min(15_000, Number(process.env.INTEGRATIONS_TICK_MS) || 15_000));
  setInterval(run, Number(process.env.INTEGRATIONS_TICK_MS) || 60_000).unref?.();
}
