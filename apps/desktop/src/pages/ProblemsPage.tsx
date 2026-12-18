import type { TableRow } from "@leetbook/core";
import { useMemo, useState } from "react";
import { AddProblemDialog } from "../components/AddProblemDialog.js";
import { DeleteProblemDialog } from "../components/table/DeleteProblemDialog.js";
import {
  ProblemsHeader,
  type ProblemsView,
  type TableDensity,
} from "../components/table/ProblemsHeader.js";
import { ProblemTable } from "../components/table/ProblemTable.js";
import {
  filterRows,
  type SortKey,
  type SortState,
  sortRows,
} from "../components/table/rowLogic.js";
import { useTableRows } from "../hooks/useTableRows.js";

export interface ProblemsPageProps {
  banner?: React.ReactNode;
  designDue?: number;
  view: ProblemsView;
  onReview?: ((ids: string[]) => void) | undefined;
  onChanged?: (() => void) | undefined;
  onOpenProblem: (id: string) => void;
  category: string | null;
  onCategoryChange: (category: string | null) => void;
  refreshKey?: unknown;
}

function emptyMessage(view: ProblemsView, filtered: boolean, category: string | null) {
  if (category && view === "due") return "Nothing here yet — nothing due in this category.";
  if (filtered) return "Nothing here yet — nothing matches these filters.";
  if (view === "due") return "No problems scheduled. Add one or practice from Problems.";
  return "Nothing here yet — add your first problem.";
}

export function ProblemsPage({
  view,
  banner,
  designDue = 0,
  onChanged,
  onReview,
  onOpenProblem,
  category,
  onCategoryChange,
  refreshKey,
}: ProblemsPageProps) {
  const { rows, loading, error, refresh } = useTableRows(view, refreshKey);
  const [sort, setSort] = useState<SortState>({
    key: view === "all" ? "title" : "nextReview",
    dir: "asc",
  });
  const [query, setQuery] = useState("");
  const [density, setDensity] = useState<TableDensity>("comfortable");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState<TableRow | null>(null);

  const visible = useMemo(
    () => sortRows(filterRows(rows, { query, category }), sort),
    [rows, query, category, sort],
  );

  const filtered = query.trim() !== "" || category !== null;
  const emptyToday = view === "due" && !filtered && rows.length === 0;
  const total = rows.length + designDue;
  const subtitle = loading
    ? "Loading…"
    : filtered
      ? `${visible.length} of ${rows.length} ${view === "due" ? "due" : "problems"}`
      : view === "due"
        ? total
          ? `${total} ${total === 1 ? "item" : "items"} ready to review`
          : "You’re caught up."
        : `${rows.length} ${rows.length === 1 ? "problem" : "problems"}`;

  const handleSort = (key: SortKey) =>
    setSort((current) =>
      current.key === key
        ? { key, dir: current.dir === "asc" ? "desc" : "asc" }
        : { key, dir: "asc" },
    );

  if (error) {
    return (
      <div className="problems-page">
        <p className="problems-page__error">
          Failed to load {view === "due" ? "due problems" : "problems"}: {error}
        </p>
      </div>
    );
  }

  return (
    <section className="problems-page" aria-label={view === "due" ? "Today" : "Problems"}>
      <ProblemsHeader
        emptyToday={emptyToday}
        view={view}
        title={view === "due" ? "Today" : "Problems"}
        subtitle={subtitle}
        query={query}
        onQueryChange={setQuery}
        category={category}
        onClearCategory={() => onCategoryChange(null)}
        density={density}
        onDensityChange={setDensity}
        onClearFilters={() => {
          setQuery("");
          onCategoryChange(null);
        }}
        onReview={
          onReview && visible.length
            ? () => onReview(visible.map((row) => row.problemId))
            : undefined
        }
        onNew={() => setDialogOpen(true)}
      />

      {banner}
      <AddProblemDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSaved={() => {
          if (onChanged) onChanged();
          else void refresh();
        }}
      />

      {emptyToday ? (
        !loading &&
        !banner && (
          <div className="today-empty">Add a problem or choose Practice now from your notes.</div>
        )
      ) : (
        <ProblemTable
          rows={visible}
          sort={sort}
          density={density}
          emptyMessage={emptyMessage(view, filtered, category)}
          onSort={handleSort}
          onOpen={onOpenProblem}
          onDelete={setDeleting}
        />
      )}

      {deleting && (
        <DeleteProblemDialog
          problemId={deleting.problemId}
          problemTitle={deleting.title}
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            if (onChanged) onChanged();
            else void refresh();
          }}
        />
      )}
    </section>
  );
}
