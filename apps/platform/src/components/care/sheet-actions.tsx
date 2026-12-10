import { PrintButton } from "@/components/print-button";

/** Buttons above a printable sheet; hidden when printing. */
export function DocSheetActions({ printLabel, children }: { printLabel: string; children?: React.ReactNode }) {
  return (
    <div className="no-print mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap gap-2">{children}</div>
      <PrintButton label={printLabel} />
    </div>
  );
}
