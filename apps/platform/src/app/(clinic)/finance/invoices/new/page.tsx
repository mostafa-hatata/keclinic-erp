import { and, eq, inArray, sql } from "drizzle-orm";
import { FilePlus2 } from "lucide-react";
import { db, getOpenCashSession, schema } from "@keclinic/db";
import { PageHeader } from "@/components/ui/page-header";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { createInvoiceAction } from "@/server/actions/modules";
import { lookupPackages, lookupPatients, lookupProducts, lookupProviders, lookupServices } from "@/server/lookups";
import { requirePermission } from "@/server/tenant";
import { InvoiceBuilder } from "./invoice-builder";

export const metadata = { title: "New invoice" };

export default async function NewInvoicePage({ searchParams }: { searchParams: Promise<{ patient?: string; appointment?: string }> }) {
  const [ctx, { m, locale }, sp] = await Promise.all([requirePermission("billing", "collect"), getI18n(), searchParams]);
  const org = ctx.orgId;
  const [patients, services, products, packages, providers, balances, session] = await Promise.all([
    lookupPatients(org),
    lookupServices(org, locale),
    lookupProducts(org),
    ctx.features.has("packages") ? lookupPackages(org) : Promise.resolve([]),
    lookupProviders(org),
    db
      .select({ patientId: schema.invoice.patientId, due: sql<string>`sum(${schema.invoice.total} - ${schema.invoice.paid})` })
      .from(schema.invoice)
      .where(and(eq(schema.invoice.organizationId, org), inArray(schema.invoice.status, ["issued", "partial"])))
      .groupBy(schema.invoice.patientId),
    getOpenCashSession(db, org),
  ]);
  const due = new Map(balances.map((b) => [b.patientId, Number(b.due)]));

  let preset: { patientId?: string; appointmentId?: string; serviceId?: string; providerUserId?: string } = { patientId: sp.patient };
  if (sp.appointment) {
    const [a] = await db
      .select({ id: schema.appointment.id, patientId: schema.appointment.patientId, serviceId: schema.appointment.serviceId, providerUserId: schema.appointment.providerUserId, patientPackageId: schema.appointment.patientPackageId })
      .from(schema.appointment)
      .where(and(eq(schema.appointment.id, sp.appointment), eq(schema.appointment.organizationId, org)));
    // a visit paid from a package has nothing to bill for the service itself
    if (a) preset = { patientId: a.patientId, appointmentId: a.id, serviceId: a.patientPackageId ? undefined : (a.serviceId ?? undefined), providerUserId: a.providerUserId ?? undefined };
  }

  const i = m.invoices;
  return (
    <div className="space-y-6">
      <PageHeader title={i.new} icon={FilePlus2} subtitle={preset.appointmentId ? i.fromVisit : undefined} />
      <InvoiceBuilder
        action={createInvoiceAction}
        patients={patients.map((p) => ({ ...p, balance: due.get(p.id) ?? 0 }))}
        services={services}
        products={products.filter((p) => p.kind === "retail" || p.price > 0)}
        packages={packages}
        providers={providers.map((p) => ({ id: p.id, name: p.name }))}
        currency={ctx.settings.currency}
        locale={locale}
        defaultTax={ctx.settings.country === "SA" ? 15 : 0}
        canOverride={can(ctx.role, "billing", "manage")}
        preset={preset}
        noCashSession={!session}
        kinds={i.kind}
        methods={m.money.methods}
        errors={m.errors}
        l={{
          patient: i.patient,
          pick: i.pick,
          items: i.items,
          addItem: i.addItem,
          description: i.description,
          qty: i.qty,
          unitPrice: i.unitPrice,
          lineDiscount: i.lineDiscount,
          provider: i.provider,
          notes: i.notes,
          subtotal: m.money.subtotal,
          invoiceDiscount: i.invoiceDiscount,
          taxRate: i.taxRate,
          tax: m.money.tax,
          total: m.money.total,
          due: m.money.due,
          payNow: i.payNow,
          payNowHint: i.payNowHint,
          openCashFirst: i.openCashFirst,
          create: i.create,
          onHand: m.stock.onHand,
          balanceWarn: i.balanceWarn("{v}"),
        }}
      />
    </div>
  );
}
