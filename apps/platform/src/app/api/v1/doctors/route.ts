import { json, withApi } from "@/server/integrations/api";
import { listDoctors } from "@/server/integrations/booking-api";

export const dynamic = "force-dynamic";

/** Doctors patients can book, each with the services they can book. */
export const GET = withApi(async (_req, ctx) => json({ doctors: await listDoctors(ctx) }));
