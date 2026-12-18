import type { SqlExecutor } from "@leetbook/core";
import { open } from "@tauri-apps/plugin-dialog";
import { useRef, useState } from "react";
import { importDroppedFiles, importLibrarySources } from "./library.js";

/**
 * Getting things into the library: picked or Finder-dropped paths (files and folders) and
 * browser Files from promise drops, into the chosen destination.
 */
export function useLibraryUpload(
  db: SqlExecutor,
  folderId: string | null,
  reload: () => Promise<void>,
  setError: (message: string) => void,
) {
  const pending = useRef<Promise<void> | null>(null);
  const errors = useRef<string[]>([]);
  const [busy, setBusy] = useState(false);

  // Serialize consecutive drops without losing the second batch or its destination.
  const upload = (sources: string[] | File[], destination = folderId) => {
    if (!sources.length) return;
    if (!pending.current) {
      setBusy(true);
      setError("");
      errors.current = [];
    }
    const batch: Promise<void> = (pending.current ?? Promise.resolve()).then(async () => {
      try {
        const failures =
          typeof sources[0] === "string"
            ? await importLibrarySources(db, sources as string[], destination)
            : await importDroppedFiles(db, sources as File[], destination);
        errors.current.push(...failures);
      } catch (reason) {
        errors.current.push(String(reason));
      } finally {
        await reload().catch((reason) => errors.current.push(String(reason)));
        if (pending.current === batch) {
          pending.current = null;
          setError(errors.current.join(" · "));
          setBusy(false);
        }
      }
    });
    pending.current = batch;
    return batch;
  };

  const choose = async (directory: boolean) => {
    try {
      const selected = await open({
        multiple: true,
        directory,
        title: directory ? "Add folders to LeetBook" : "Add files to LeetBook",
      });
      if (selected) await upload(Array.isArray(selected) ? selected : [selected]);
    } catch (reason) {
      setError(String(reason));
    }
  };

  return { busy, upload, choose };
}
