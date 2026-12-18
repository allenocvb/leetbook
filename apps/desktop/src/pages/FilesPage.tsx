import { folderTrail, type LibraryFile } from "@leetbook/core";
import { useRef, useState } from "react";
import { FilesBreadcrumbs } from "../components/files/FilesBreadcrumbs.js";
import { FilesPageHeader } from "../components/files/FilesPageHeader.js";
import { FilesTable } from "../components/files/FilesTable.js";
import { useDb } from "../db/DbContext.js";
import { deleteLibraryItem, openLibraryFile } from "../files/library.js";
import { placeBefore, siblingIds, stepBefore } from "../files/librarySiblings.js";
import { folderAt, type Landing } from "../files/rowDrop.js";
import { useBrowserFileDrop } from "../files/useBrowserFileDrop.js";
import { useFileDrop } from "../files/useFileDrop.js";
import { type LibraryItem, useFileLibrary } from "../files/useFileLibrary.js";
import { useLibraryUpload } from "../files/useLibraryUpload.js";
import { useRowMove } from "../files/useRowMove.js";
import "../components/table/ProblemsPage.css";
import "./FilesPage.css";

export function FilesPage() {
  const db = useDb();
  const target = useRef<HTMLElement>(null);
  const [error, setError] = useState("");
  const [folderId, setFolderId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [hover, setHover] = useState<Landing | null>(null);
  const library = useFileLibrary(db, setError);
  const { files, folders } = library;

  const { busy, upload, choose } = useLibraryUpload(db, folderId, library.reload, setError);
  const hoverFolder = (element: Element | null) => {
    const next = folderAt(element);
    setHover((previous) => (previous?.id === next?.id ? previous : next));
  };
  const save = (sources: string[] | File[], element: Element | null) => {
    const destination = folderAt(element);
    void upload(sources, destination ? destination.id : folderId);
  };
  const nativeDragging = useFileDrop(
    target,
    (paths, point) => save(paths, document.elementFromPoint(point.x, point.y)),
    setError,
    hoverFolder,
  );
  const browserDragging = useBrowserFileDrop(target, save, hoverFolder);
  const dragging = nativeDragging || browserDragging;
  const openFile = (file: LibraryFile) => {
    setError("");
    void openLibraryFile(file).catch((reason: unknown) =>
      setError(`Could not open ${file.name}: ${String(reason)}`),
    );
  };

  const trail = folderTrail(folders, folderId);
  const parentOfCurrent = trail.at(-2)?.id ?? null;
  const search = query.trim().toLowerCase();
  const visibleFolders = folders.filter((folder) =>
    search ? folder.name.toLowerCase().includes(search) : folder.parentId === folderId,
  );
  const visibleFiles = files.filter((file) =>
    search ? file.name.toLowerCase().includes(search) : file.folderId === folderId,
  );
  const folderCounts = new Map<string, number>();
  for (const item of [...files.map((f) => f.folderId), ...folders.map((f) => f.parentId)]) {
    if (item) folderCounts.set(item, (folderCounts.get(item) ?? 0) + 1);
  }

  const { move, press } = useRowMove((item, { zone, id }) => {
    if (zone === "into") void library.moveInto(item, id);
    else if (id) {
      const ids = siblingIds(item, folderId, files, folders);
      void library.reorder(item, folderId, placeBefore(ids, item, id, zone));
    }
  });
  const landing = dragging ? hover : (move?.landing ?? null);
  const keyMove = (item: LibraryItem, direction: "up" | "down" | "out") => {
    if (direction === "out") {
      if (folderId !== null) void library.moveInto(item, parentOfCurrent);
      return;
    }
    const before = stepBefore(siblingIds(item, folderId, files, folders), item, direction);
    if (before !== undefined) void library.reorder(item, folderId, before);
  };

  return (
    <section
      ref={target}
      className={`problems-page files-page${dragging ? " files-page--dragging" : ""}`}
      aria-label="Files & Notes"
      aria-busy={busy}
      data-moving={!!move || undefined}
    >
      <FilesPageHeader
        query={query}
        busy={busy}
        error={error}
        onQuery={setQuery}
        onUploadFiles={() => void choose(false)}
        onUploadFolder={() => void choose(true)}
        onNewFolder={() => setCreatingFolder(true)}
      >
        <FilesBreadcrumbs
          trail={trail}
          over={landing?.id}
          onOpen={(id) => {
            setQuery("");
            setFolderId(id);
          }}
        />
      </FilesPageHeader>
      <FilesTable
        folders={visibleFolders}
        files={visibleFiles}
        folderCounts={folderCounts}
        loading={library.loading}
        filtered={!!search}
        creatingFolder={creatingFolder}
        dragged={move?.item ?? null}
        landing={landing}
        onPress={press}
        onOpen={openFile}
        onOpenFolder={(folder) => {
          setQuery("");
          setFolderId(folder.id);
        }}
        onCreateFolder={(name) => {
          setCreatingFolder(false);
          void library.createFolder(name, folderId);
        }}
        onCancelFolder={() => setCreatingFolder(false)}
        onKeyMove={keyMove}
        onDelete={(item) => {
          setError("");
          void deleteLibraryItem(db, item)
            .catch((reason: unknown) => setError(String(reason)))
            .finally(() => void library.reload());
        }}
      />
      <div className="files-page__footer" role="status">
        {dragging
          ? `Drop to save a copy in ${hover?.name ?? trail.at(-1)?.name ?? "All files"}`
          : move
            ? "Drop on a folder or a breadcrumb to move · Drop between rows to reorder · Esc cancels"
            : busy
              ? "Saving files locally…"
              : `${files.length} ${files.length === 1 ? "file" : "files"} · ${search ? "Clear search to move items" : "Drag rows to organize · ⌥↑/↓ to reorder"}`}
      </div>
    </section>
  );
}
