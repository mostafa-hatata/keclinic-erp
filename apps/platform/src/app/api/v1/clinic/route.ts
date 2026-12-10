import { json, withApi } from "@/server/integrations/api";
import { clinicInfo } from "@/server/integrations/booking-api";

export const dynamic = "force-dynamic";

export const GET = withApi(async (_req, ctx) => json(await clinicInfo(ctx)));
