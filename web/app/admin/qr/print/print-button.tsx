'use client';

export function PrintButton({ disabled }: { disabled: boolean }) {
  return (
    <button className="primary" disabled={disabled} onClick={() => window.print()}>
      Print or save as PDF
    </button>
  );
}
