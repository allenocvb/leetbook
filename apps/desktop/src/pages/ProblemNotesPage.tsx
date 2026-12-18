import {
  createNotesRepo,
  createProblemsRepo,
  createReviewsRepo,
  createSchedulingRepo,
  type Note,
  type Problem,
  type Review,
  type SchedulingState,
} from "@leetbook/core";
import { useEffect, useState } from "react";
import { CodeSnapshot } from "../components/CodeSnapshot.js";
import { EditProblemDialog } from "../components/EditProblemDialog.js";
import { NoteEditor } from "../components/editor/NoteEditor.js";
import { ProblemNotesHeader } from "../components/notes/ProblemNotesHeader.js";
import { ReviewHistory } from "../components/notes/ReviewHistory.js";
import { CorrectReviewDialog } from "../components/review/CorrectReviewDialog.js";
import { LogReviewDialog } from "../components/review/LogReviewDialog.js";
import { Divider } from "../components/ui/Divider.js";
import { useDb } from "../db/DbContext.js";
import { useNoteAutosave } from "../hooks/useNoteAutosave.js";
import "./ProblemNotesPage.css";

export interface ProblemNotesPageProps {
  problemId: string;
  onPractice?: (() => void) | undefined;
  backLabel?: string | undefined;
  onBack: () => void;
  /** Autosave debounce; tests pass 0. */
  saveDelayMs?: number;
}

export function ProblemNotesPage({
  problemId,
  onBack,
  onPractice,
  backLabel,
  saveDelayMs = 600,
}: ProblemNotesPageProps) {
  const db = useDb();
  const [problem, setProblem] = useState<Problem | null>(null);
  const [scheduling, setScheduling] = useState<SchedulingState | null>(null);
  const [note, setNote] = useState<Note | null | "loading">("loading");
  const [reviews, setReviews] = useState<Review[]>([]);
  const [history, setHistory] = useState(false);
  const [editing, setEditing] = useState(false);
  const [loggingReview, setLoggingReview] = useState(false);
  const [correctingReview, setCorrectingReview] = useState(false);
  const { saveState, handleChange, discardPending } = useNoteAutosave(db, problemId, saveDelayMs);

  // Stop autosaving before the row disappears, or the unmount flush recreates its note.
  const deleteProblem = async () => {
    await discardPending();
    await createProblemsRepo(db).remove(problemId);
    onBack();
  };

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const [p, s, n, reviews] = await Promise.all([
        createProblemsRepo(db).getById(problemId),
        createSchedulingRepo(db).get(problemId),
        createNotesRepo(db).get(problemId),
        createReviewsRepo(db).listByProblem(problemId),
      ]);
      if (cancelled) return;
      setProblem(p);
      setScheduling(s);
      setNote(n);
      setReviews(reviews);
    })();
    return () => {
      cancelled = true;
    };
  }, [db, problemId]);

  if (note === "loading") return null;
  if (!problem) return <p className="problem-notes-page__error">Problem not found.</p>;

  const snapshot = reviews.filter((review) => review.codeSnapshot !== null).at(-1) ?? null;
  const latestReview = reviews.at(-1) ?? null;
  const refreshReviewData = async () => {
    const [nextScheduling, nextReviews] = await Promise.all([
      createSchedulingRepo(db).get(problem.id),
      createReviewsRepo(db).listByProblem(problem.id),
    ]);
    setScheduling(nextScheduling);
    setReviews(nextReviews);
  };
  /*
   * Everything but the note: the editor is uncontrolled after mount, so re-reading the note
   * would either do nothing or overwrite what is being typed.
   */
  const refreshAll = async () => {
    const [nextProblem] = await Promise.all([
      createProblemsRepo(db).getById(problem.id),
      refreshReviewData(),
    ]);
    if (nextProblem) setProblem(nextProblem);
  };

  return (
    <div className="problem-notes-page">
      <div className="problem-notes-page__content">
        <ProblemNotesHeader
          problem={problem}
          scheduling={scheduling}
          reviews={reviews}
          onBack={onBack}
          onPractice={onPractice}
          backLabel={backLabel}
          onEdit={() => setEditing(true)}
          onLogReview={() => setLoggingReview(true)}
          onDelete={deleteProblem}
          onRefresh={refreshAll}
        />

        <Divider className="problem-notes-page__divider" />
        <div className="problem-notes-page__document">
          <span
            className="problem-notes-page__save-status"
            data-state={saveState}
            aria-live="polite"
          >
            {saveState === "pending"
              ? "Saving…"
              : saveState === "saved"
                ? "Saved"
                : saveState === "error"
                  ? "Save failed"
                  : ""}
          </span>

          <NoteEditor initialContentJson={note?.contentJson ?? null} onChange={handleChange} />
          {snapshot && <CodeSnapshot review={snapshot} />}
          {reviews.length > 0 && (
            <>
              <button
                className="notes-disclosure"
                type="button"
                aria-expanded={history}
                onClick={() => setHistory(!history)}
              >
                Review history · {reviews.length}
              </button>
              {history && (
                <ReviewHistory
                  reviews={reviews}
                  onCorrectLatest={() => setCorrectingReview(true)}
                />
              )}
            </>
          )}
        </div>

        {editing && (
          <EditProblemDialog
            key={problem.id}
            problem={problem}
            onClose={() => setEditing(false)}
            onSaved={setProblem}
          />
        )}
        {loggingReview && (
          <LogReviewDialog
            problemId={problem.id}
            problemTitle={problem.title}
            onClose={() => setLoggingReview(false)}
            onLogged={refreshReviewData}
          />
        )}
        {correctingReview && latestReview && (
          <CorrectReviewDialog
            problemId={problem.id}
            problemTitle={problem.title}
            currentScore={latestReview.score}
            currentReviewedAt={latestReview.reviewedAt}
            currentReviewCount={scheduling?.reviewCount ?? reviews.length}
            onClose={() => setCorrectingReview(false)}
            onCorrected={refreshReviewData}
          />
        )}
      </div>
    </div>
  );
}
