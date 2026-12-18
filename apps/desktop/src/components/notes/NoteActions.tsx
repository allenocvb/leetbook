import { type ReactNode, useEffect, useRef, useState } from "react";
import { Button } from "../ui/Button.js";

/** Keep infrequent edits and destructive actions away from the writing surface. */
export function NoteActions({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const group = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function outside(event: Event) {
      if (!group.current?.contains(event.target as Node)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        group.current?.querySelector("button")?.focus();
      }
    }
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);
  return (
    <div ref={group} className="note-actions">
      <Button
        variant="ghost"
        aria-label="More actions"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        •••
      </Button>
      {open && <div className="note-actions__panel">{children}</div>}
    </div>
  );
}
