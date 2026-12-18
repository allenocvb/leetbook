import type { LibraryFolder } from "@leetbook/core";
import { Fragment } from "react";

export function FilesBreadcrumbs({
  trail,
  over,
  onOpen,
}: {
  trail: LibraryFolder[];
  over: string | null | undefined;
  onOpen: (id: string | null) => void;
}) {
  const crumbs = [{ id: null, name: "All files" }, ...trail];
  return (
    <nav className="files-crumbs" aria-label="Folder path">
      {crumbs.map((crumb, index) => (
        <Fragment key={crumb.id ?? "root"}>
          {index > 0 && (
            <span className="files-crumbs__sep" aria-hidden="true">
              /
            </span>
          )}
          <button
            type="button"
            className="files-crumbs__crumb"
            data-folder={crumb.id ?? ""}
            data-name={crumb.name}
            aria-current={index === crumbs.length - 1 ? "page" : undefined}
            data-over={over === crumb.id || undefined}
            onClick={() => onOpen(crumb.id)}
          >
            {crumb.name}
          </button>
        </Fragment>
      ))}
    </nav>
  );
}
