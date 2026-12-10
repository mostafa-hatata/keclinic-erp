import { sql } from "drizzle-orm";
import type { DB } from "../client";
import { counter } from "../schema";

export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
export type Conn = DB | Tx;

/** Atomically returns the next number of a per-clinic sequence (invoice, purchase_order...). */
export async function nextNumber(tx: Conn, organizationId: string, key: string): Promise<number> {
  const [row] = await tx
    .insert(counter)
    .values({ organizationId, key, value: 1 })
    .onConflictDoUpdate({ target: [counter.organizationId, counter.key], set: { value: sql`${counter.value} + 1` } })
    .returning({ value: counter.value });
  return row!.value;
}
