"use client";
import { useState } from "react";

/** Target select that shows the URL box or the form picker only when needed. */
export function LinkTarget({ targets, forms, t }: { targets: Record<string, string>; forms: { id: string; name: string }[]; t: { target: string; url: string; form: string } }) {
  const [v, setV] = useState("site");
  return (
    <>
      <div>
        <label className="label" htmlFor="target">{t.target}</label>
        <select id="target" name="target" className="input" value={v} onChange={(e) => setV(e.target.value)}>
          {Object.entries(targets).filter(([k]) => k !== "form" || forms.length > 0).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </select>
      </div>
      {v === "custom" && (
        <div>
          <label className="label" htmlFor="url">{t.url}</label>
          <input id="url" name="url" type="url" required className="input" dir="ltr" placeholder="https://" />
        </div>
      )}
      {v === "form" && (
        <div>
          <label className="label" htmlFor="formId">{t.form}</label>
          <select id="formId" name="formId" className="input">{forms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
        </div>
      )}
    </>
  );
}
