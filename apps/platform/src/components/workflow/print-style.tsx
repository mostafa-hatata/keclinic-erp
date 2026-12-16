/** The clinic's print layout (paper, margins, font, header and footer lines) applied to every printed page. */
export function PrintStyle({ layout }: { layout: { paper: string; letterhead: boolean; marginTopMm: number; marginBottomMm: number; showLogo: boolean; fontScale: number; headerNote: string | null; footerNote: string | null } }) {
  const size = layout.paper === "A5" ? "A5" : layout.paper === "thermal80" ? "80mm auto" : "A4";
  const css = `@media print {
  @page { size: ${size}; margin: ${layout.marginTopMm}mm 10mm ${layout.marginBottomMm}mm 10mm; }
  html { font-size: ${layout.fontScale}%; }
  .print-head, .print-foot { display: block !important; }
  ${layout.letterhead ? ".print-letterhead-hide { display: none !important; }" : ""}
  ${layout.showLogo ? "" : ".print-logo { display: none !important; }"}
}`;
  return (
    <>
      <style>{css}</style>
      {layout.headerNote && !layout.letterhead && <div className="print-head hidden pb-2 text-center text-sm">{layout.headerNote}</div>}
      {layout.footerNote && <div className="print-foot fixed inset-x-0 bottom-0 hidden text-center text-xs">{layout.footerNote}</div>}
    </>
  );
}
