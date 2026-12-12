import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements, adminAc, ownerAc } from "better-auth/plugins/organization/access";

/**
 * Clinic roles. Add a resource here when a new module ships (e.g. "inventory"),
 * then grant it to the roles that need it. Checked on the server in every action.
 */
export const statements = {
  ...defaultStatements,
  /** import/export: the whole patient list in and out as a spreadsheet (owner and admin) */
  patient: ["read", "create", "update", "delete", "import", "export"],
  /** read_all: every doctor's appointments; without it a doctor sees only their own */
  appointment: ["read", "read_all", "create", "update", "delete"],
  service: ["read", "create", "update", "delete"],
  billing: ["read", "collect", "manage"],
  inventory: ["read", "manage"],
  report: ["read"],
  settings: ["read", "update"],
  /** Medical history, photos and AI summaries: clinical staff only, never reception or accounts. */
  medical: ["read", "write"],
  team: ["read", "manage"],
  crm: ["read", "manage"],
} as const;

export const ac = createAccessControl(statements);

const all = {
  patient: ["read", "create", "update", "delete", "import", "export"],
  appointment: ["read", "read_all", "create", "update", "delete"],
  service: ["read", "create", "update", "delete"],
  billing: ["read", "collect", "manage"],
  inventory: ["read", "manage"],
  report: ["read"],
  settings: ["read", "update"],
  medical: ["read", "write"],
  team: ["read", "manage"],
  crm: ["read", "manage"],
} as const;

export const roles = {
  owner: ac.newRole({ ...ownerAc.statements, ...all }),
  admin: ac.newRole({ ...adminAc.statements, ...all }),
  doctor: ac.newRole({
    patient: ["read", "create", "update"],
    appointment: ["read", "create", "update"],
    service: ["read"],
    inventory: ["read"],
    settings: ["read"],
    medical: ["read", "write"],
    crm: ["read"],
  }),
  /** Nurse / doctor's assistant: prepares the patient (vitals, intake), sees the record, no money. */
  nurse: ac.newRole({
    patient: ["read", "update"],
    appointment: ["read", "read_all", "update"],
    service: ["read"],
    inventory: ["read"],
    settings: ["read"],
    medical: ["read", "write"],
  }),
  reception: ac.newRole({
    patient: ["read", "create", "update"],
    appointment: ["read", "read_all", "create", "update", "delete"],
    service: ["read"],
    billing: ["read", "collect"],
    inventory: ["read"],
    settings: ["read"],
    crm: ["read", "manage"],
  }),
  accountant: ac.newRole({
    patient: ["read"],
    appointment: ["read", "read_all"],
    service: ["read"],
    billing: ["read", "collect", "manage"],
    inventory: ["read", "manage"],
    report: ["read"],
    settings: ["read"],
    team: ["read"],
    crm: ["read"],
  }),
};

export type ClinicRole = keyof typeof roles;
export type Resource = Exclude<keyof typeof all, never>;
export type Action<R extends Resource> = (typeof all)[R][number];

/** Pure permission check usable anywhere on the server. */
export function can<R extends Resource>(roleField: string, resource: R, action: Action<R>): boolean {
  return roleField
    .split(",")
    .map((r) => r.trim())
    .some((r) => {
      const role = roles[r as ClinicRole];
      if (!role) return false;
      return role.authorize({ [resource]: [action] } as never).success;
    });
}

/** Roles the owner can give from the team page. */
export const ASSIGNABLE_ROLES = ["admin", "doctor", "nurse", "reception", "accountant"] as const;
export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

export function hasRole(roleField: string, role: ClinicRole) {
  return roleField.split(",").map((r) => r.trim()).includes(role);
}
