import "server-only";
import { and, eq, ne, sql } from "drizzle-orm";
import { autoSendRecalls, db, schema } from "@keclinic/db";
import { kechat } from "./integrations/config";

let last = 0;

/**
 * Automatic recall reminders: every 15 minutes, for clinics with WhatsApp (KeChat) connected
 * and at least one recall rule on auto-send, queue the reminders that fell due. KeChat's
 * worker then sends them from the CRM outbox.
 */
export async function crmAutoTick() {
  if (Date.now() - last < 15 * 60_000) return;
  last = Date.now();
  if (!kechat.live) return;
  const clinics = await db
    .selectDistinct({ orgId: schema.organization.id, clinicName: schema.organization.name, timezone: schema.clinicSettings.timezone })
    .from(schema.integrationConnection)
    .innerJoin(schema.organization, eq(schema.organization.id, schema.integrationConnection.organizationId))
    .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.organization.id))
    .where(
      and(
        eq(schema.integrationConnection.provider, "kechat"),
        eq(schema.integrationConnection.status, "active"),
        ne(schema.clinicSettings.plan, "suspended"),
        // The CRM module switched off for this clinic (flexible plan) stops automatic sends.
        sql`not exists (select 1 from clinic_feature f where f.organization_id = ${schema.organization.id} and f.feature = 'crm' and f.enabled = false)`,
        sql`exists (select 1 from crm_recall_rule r where r.organization_id = ${schema.organization.id} and r.auto_send and r.active)`,
      ),
    );
  for (const c of clinics) {
    try {
      await autoSendRecalls(db, { organizationId: c.orgId, clinicName: c.clinicName, timezone: c.timezone });
    } catch (e) {
      console.error("[crm] auto recalls", c.orgId, e);
    }
  }
}
