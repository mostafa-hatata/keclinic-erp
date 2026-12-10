import { json, withApi } from "@/server/integrations/api";
import { confirmAppointment } from "@/server/integrations/booking-api";

export const dynamic = "force-dynamic";

/** The patient confirmed (reminder button). Safe to repeat. */
export const POST = withApi<{ id: string }>(async (_req, ctx, { id }) => json(await confirmAppointment(ctx, id)));
