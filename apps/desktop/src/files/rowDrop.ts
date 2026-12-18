import type { LibraryItem } from "./useFileLibrary.js";

export type DropZone = "before" | "after" | "into";

/**
 * Where a dragged item would land on a row, given how far down the row the pointer is (0–1).
 * Folders list before files, so a file dropped on a folder always goes into it, and a folder
 * can't be ordered among files. A folder dropped on another folder's edge reorders; its middle
 * moves the folder inside.
 */
export function dropZone(
  target: LibraryItem,
  dragged: LibraryItem,
  fraction: number,
): DropZone | null {
  if (target.kind === dragged.kind && target.id === dragged.id) return null;
  if (target.kind === "folder") {
    if (dragged.kind === "file") return "into";
    if (fraction < 0.25) return "before";
    if (fraction > 0.75) return "after";
    return "into";
  }
  if (dragged.kind === "folder") return null;
  return fraction < 0.5 ? "before" : "after";
}

export interface Landing {
  id: string | null;
  zone: DropZone;
  name: string;
}

export function folderAt(element: Element | null): Landing | null {
  const folder = element?.closest<HTMLElement>("[data-folder]");
  if (!folder) return null;
  return { id: folder.dataset.folder || null, name: folder.dataset.name ?? "", zone: "into" };
}

export function landingAt(element: Element | null, y: number, source: LibraryItem): Landing | null {
  const row = element?.closest<HTMLElement>("[data-row]");
  if (!row) {
    if (element?.closest('[aria-current="page"]')) return null;
    const folder = folderAt(element);
    if (folder) return folder;
    // The empty space below a short list is a generous last-position target.
    const rows = element
      ?.closest(".files-page__body")
      ?.querySelectorAll<HTMLElement>(`[data-row="${source.kind}"]`);
    const last = rows?.[rows.length - 1];
    if (!last || y < last.getBoundingClientRect().bottom || last.dataset.id === source.id)
      return null;
    return { id: last.dataset.id ?? null, name: last.dataset.name ?? "", zone: "after" };
  }
  const { top, height } = row.getBoundingClientRect();
  const id = row.dataset.id ?? "";
  const zone = dropZone(
    { kind: row.dataset.row === "folder" ? "folder" : "file", id },
    source,
    height ? (y - top) / height : 0.5,
  );
  return zone ? { id, zone, name: row.dataset.name ?? "" } : null;
}
