/** Where a before/after case stands with the patient's publishing consent. */
export type CaseConsent = "none" | "pending" | "signed" | "withdrawn" | "void";

export function caseConsent(formStatus: string | null | undefined, withdrawnAt: Date | null | undefined): CaseConsent {
  if (withdrawnAt) return "withdrawn";
  if (!formStatus) return "none";
  if (formStatus === "signed") return "signed";
  if (formStatus === "pending") return "pending";
  return "void";
}

/** A case shows on the clinic website only when every one of these holds. */
export function isPublic(c: { published: boolean; consent: CaseConsent }): boolean {
  return c.published && c.consent === "signed";
}
