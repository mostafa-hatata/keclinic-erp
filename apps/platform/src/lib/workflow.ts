import { can } from "./permissions";

/** Approving a move is for the front desk and managers (owner, admin, reception), never a doctor or nurse alone. */
export const canApproveMoves = (role: string) => can(role, "appointment", "delete");

/** "short:3" / "waste:18" / "requested:4" notices from the workflow actions. */
export function parseNotice(n: string | undefined) {
  if (!n) return null;
  const [kind, value] = n.split(":");
  return { kind: kind ?? "", value: value ? Number(value) : 0 };
}
