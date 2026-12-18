"use client";

/** Opens the browser's print dialog; there, "Save as PDF" (or Share → Save to Files on iPhone) makes the PDF. */
export function PrintButton() {
  return (
    <button type="button" className="btn btn-primary" onClick={() => window.print()}>
      طباعة / حفظ PDF
    </button>
  );
}
