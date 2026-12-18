import { ProblemsPage } from "./ProblemsPage.js";

export interface AllProblemsPageProps {
  onOpenProblem: (id: string) => void;
  onChanged?: (() => void) | undefined;
  category?: string | null;
  onCategoryChange?: (category: string | null) => void;
  refreshKey?: unknown;
}

export function AllProblemsPage({
  onOpenProblem,
  onChanged,
  category = null,
  onCategoryChange = () => undefined,
  refreshKey,
}: AllProblemsPageProps) {
  return (
    <ProblemsPage
      view="all"
      onChanged={onChanged}
      onOpenProblem={onOpenProblem}
      category={category}
      onCategoryChange={onCategoryChange}
      refreshKey={refreshKey}
    />
  );
}
