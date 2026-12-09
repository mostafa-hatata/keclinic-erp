import { randomUUID } from "node:crypto";

/** Opaque, sortable-enough ids with a readable prefix (pat_..., apt_...). */
export function newId(prefix: string): string {
  return `${prefix}_${randomUUID().replaceAll("-", "")}`;
}
