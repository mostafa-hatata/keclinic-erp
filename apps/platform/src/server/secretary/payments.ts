import "server-only";

/**
 * Payments in the WhatsApp chat (payment link, InstaPay screenshot). The payments module
 * (server/payments/links.ts) registers itself here; until it does, the AI simply doesn't
 * offer payment tools. Keeps the two features independent.
 */
export type PaymentsAdapter = {
  createPaymentLink(input: {
    orgId: string;
    appointmentId?: string;
    patientId?: string;
    amount?: number;
    purpose: "deposit" | "package" | "balance";
    source?: "kechat";
  }): Promise<{ id: string; url: string; amount: number; currency: string; expiresAt: string | Date }>;
  paymentStatus(input: { orgId: string; linkId: string }): Promise<string>;
  submitInstapayProof(input: {
    orgId: string;
    appointmentId?: string;
    linkId?: string;
    amount: number;
    senderHandle: string;
    imageUrl?: string;
  }): Promise<{ id: string; status: string }>;
};

let adapter: PaymentsAdapter | null = null;

export function setPaymentsAdapter(a: PaymentsAdapter) {
  adapter = a;
}

export const payments = () => adapter;
