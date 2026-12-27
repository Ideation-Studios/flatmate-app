"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Bottom sheet dialog. Closes on scrim tap and Escape, returns focus on close. */
export function Sheet({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Runs only when the sheet opens or closes, so typing never moves focus.
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    // Start in the first field if there is one; otherwise on the dialog itself, so a
    // long sheet opens at the top instead of scrolling down to its first button.
    const field = ref.current?.querySelector<HTMLElement>("input, select, textarea");
    (field ?? ref.current)?.focus({ preventScroll: !field });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={label} ref={ref} tabIndex={-1}>
        <div className="grab" />
        {children}
      </div>
    </div>
  );
}
