"use client";

import { X } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef } from "react";

export function DetailSheet({ title, subtitle, art, children, onClose }: {
  title: string;
  subtitle?: string;
  art?: ReactNode;
  children: ReactNode;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const subtitleId = useId();
  const pressedOnBackdrop = useRef(false);
  const hiding = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    closeRef.current?.focus();
    // Next keeps a route it leaves mounted but hidden. A modal dialog left open there makes
    // the page the user moved to inert, so close it whenever this effect is torn down.
    // The close is silent: React also runs this cleanup on a Strict Mode remount, which must not
    // clear the caller's state.
    return () => { if (dialog.open) { hiding.current = true; dialog.close(); } };
  }, []);

  return (
    <dialog ref={dialogRef} className="detail-sheet" aria-labelledby={titleId} aria-describedby={subtitle ? subtitleId : undefined}
      onClose={() => { if (hiding.current) { hiding.current = false; return; } onClose(); }}
      onPointerDown={(event) => { pressedOnBackdrop.current = event.target === event.currentTarget; }}
      onClick={(event) => {
        if (pressedOnBackdrop.current && event.target === event.currentTarget) event.currentTarget.close();
        pressedOnBackdrop.current = false;
      }}>
      <div className="detail-sheet-content">
        <header className="detail-sheet-header">
          {art}
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-[19px] font-semibold leading-tight tracking-tight wrap-anywhere">{title}</h2>
            {subtitle && <p id={subtitleId} className="mt-1 text-[13px] text-ink-2">{subtitle}</p>}
          </div>
          <button ref={closeRef} type="button" className="header-icon shrink-0 self-start" aria-label="Close details"
            onClick={() => dialogRef.current?.close()}><X size={19} aria-hidden /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
