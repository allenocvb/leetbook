import { DueDesignBanner } from "../components/design/DueDesignBanner.js";

import { ProblemsPage } from "./ProblemsPage.js";
import "./DueTodayPage.css";

export function DueTodayPage({
  onOpenProblem,
  onChanged,
  onReview,
  category = null,
  onCategoryChange = () => undefined,
  refreshKey,
  designDue = 0,
  onReviewDesign = () => undefined,
}: {
  onOpenProblem: (id: string) => void;
  onReview?: ((ids: string[]) => void) | undefined;
  onChanged?: (() => void) | undefined;
  category?: string | null;
  onCategoryChange?: (category: string | null) => void;
  refreshKey?: unknown;
  /** Design topics due, surfaced as a banner rather than mixed into the table. */
  designDue?: number;
  onReviewDesign?: () => void;
}) {
  return (
    <div className="due-today-page">
      <ProblemsPage
        view="due"
        banner={
          designDue > 0 ? <DueDesignBanner count={designDue} onReview={onReviewDesign} /> : null
        }
        designDue={designDue}
        onChanged={onChanged}
        onReview={onReview}
        onOpenProblem={onOpenProblem}
        category={category}
        onCategoryChange={onCategoryChange}
        refreshKey={refreshKey}
      />
    </div>
  );
}
