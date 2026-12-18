import { type MouseEvent as ReactMouseEvent, useEffect, useRef, useState } from "react";
import { type Landing, landingAt } from "./rowDrop.js";
import type { LibraryItem } from "./useFileLibrary.js";

interface Move {
  item: LibraryItem;
  landing: Landing | null;
}

// Keep row moves local to the table. OS drag sessions can take over HTML drags in a webview.
export function useRowMove(commit: (item: LibraryItem, landing: Landing) => void) {
  const [move, setMove] = useState<Move | null>(null);
  const cancel = useRef<(() => void) | null>(null);
  useEffect(() => () => cancel.current?.(), []);

  function press(event: ReactMouseEvent<HTMLTableRowElement>, item: LibraryItem) {
    if (event.button !== 0 || (event.target as Element).closest("button,input")) return;
    event.preventDefault();
    cancel.current?.();
    const row = event.currentTarget;
    const body = row.closest<HTMLElement>(".files-page__body");
    const startX = event.clientX,
      startY = event.clientY;
    let active = false;
    let frame = 0;
    const label = document.createElement("div");
    label.className = "files-move";
    label.setAttribute("aria-hidden", "true");
    const controller = new AbortController();
    const { signal } = controller;
    function finish() {
      controller.abort();
      cancelAnimationFrame(frame);
      label.remove();
      cancel.current = null;
      setMove(null);
    }
    cancel.current = finish;
    function locate(x: number, y: number) {
      return landingAt(document.elementFromPoint(x, y), y, item);
    }
    function preview(x: number, y: number) {
      const landing = locate(x, y);
      setMove((previous) =>
        previous && previous.landing?.id === landing?.id && previous.landing?.zone === landing?.zone
          ? previous
          : { item, landing },
      );
      label.textContent = landing
        ? `${landing.zone === "into" ? "Move to" : landing.zone === "before" ? "Before" : "After"} ${landing.name}`
        : (row.dataset.name ?? "");
      label.style.left = `${Math.min(x + 14, window.innerWidth - label.offsetWidth - 8)}px`;
      label.style.top = `${Math.min(y + 14, window.innerHeight - label.offsetHeight - 8)}px`;
      cancelAnimationFrame(frame);
      if (!body) return;
      const bounds = body.getBoundingClientRect();
      if (x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom) return;
      const step = y < bounds.top + 72 ? -10 : y > bounds.bottom - 40 ? 10 : 0;
      if (step)
        frame = requestAnimationFrame(() => {
          const old = body.scrollTop;
          body.scrollTop += step;
          if (old !== body.scrollTop) preview(x, y);
        });
    }
    window.addEventListener(
      "mousemove",
      (e) => {
        if (!active) {
          if (Math.hypot(e.clientX - startX, e.clientY - startY) < 4) return;
          active = true;
          document.body.append(label);
        }
        preview(e.clientX, e.clientY);
      },
      { signal },
    );
    window.addEventListener(
      "mouseup",
      (e) => {
        finish();
        const landing = active && locate(e.clientX, e.clientY);
        if (landing) commit(item, landing);
      },
      { signal },
    );
    window.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Escape") finish();
      },
      { signal },
    );
    window.addEventListener("blur", finish, { signal });
  }
  return { move, press };
}
