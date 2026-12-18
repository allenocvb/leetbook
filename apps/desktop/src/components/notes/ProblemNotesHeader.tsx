import type { Problem, Review, SchedulingState } from "@leetbook/core";
import { useState } from "react";
import { NoteActions } from "../notes/NoteActions.js";
import { DifficultyText } from "../table/pills.js";
import { Button } from "../ui/Button.js";
import { ExternalLinkButton } from "../ui/ExternalLinkButton.js";
import "./ProblemNotesHeader.css";

export interface ProblemNotesHeaderProps {
  problem: Problem;
  scheduling: SchedulingState | null;
  reviews: Review[];
  onPractice?: (() => void) | undefined;
  backLabel?: string | undefined;
  onBack: () => void;
  onEdit: () => void;
  onLogReview: () => void;
  onDelete: () => void | Promise<void>;
  /** Re-reads the problem, schedule and review history, e.g. after an extension capture. */
  onRefresh: () => void | Promise<void>;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_MS = 86_400_000;

export function formatNoteDate(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
}

export function formatDueDate(iso: string | null, now: Date = new Date()): string {
  if (!iso) return "—";
  const due = new Date(iso);
  if (Number.isNaN(due.getTime())) return "—";
  const dueDay = Date.UTC(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate());
  const nowDay = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const days = Math.round((dueDay - nowDay) / DAY_MS);
  const relative =
    days === 0
      ? "today"
      : days === 1
        ? "tomorrow"
        : days > 1
          ? `in ${days} days`
          : `${Math.abs(days)} day${days === -1 ? "" : "s"} overdue`;
  return `${formatNoteDate(iso)} · ${relative}`;
}

function latestPerformance(reviews: Review[]): Review | null {
  for (let index = reviews.length - 1; index >= 0; index--) {
    const review = reviews[index];
    if (review && (review.runtimeMs !== null || review.memoryMb !== null)) return review;
  }
  return null;
}

/**
 * Destructive action with an inline confirm step, matching the pairing-token regenerate
 * control: the trigger is replaced in place by Cancel/Delete rather than opening a dialog.
 */
function DeleteProblemAction({
  title,
  onDelete,
}: {
  title: string;
  onDelete: () => void | Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);

  if (!confirming) {
    return (
      <Button variant="ghost" onClick={() => setConfirming(true)}>
        Delete
      </Button>
    );
  }

  return (
    <span className="problem-notes-header__confirm">
      <span className="problem-notes-header__confirm-label">Delete for good?</span>
      <Button variant="ghost" onClick={() => setConfirming(false)} disabled={pending}>
        Cancel
      </Button>
      <Button
        variant="outline"
        aria-label={`Delete ${title}`}
        disabled={pending}
        onClick={() => {
          setPending(true);
          void Promise.resolve(onDelete()).finally(() => setPending(false));
        }}
      >
        {pending ? "Deleting…" : "Delete"}
      </Button>
    </span>
  );
}

export function ProblemNotesHeader({
  problem,
  scheduling,
  reviews,
  onPractice,
  backLabel = "Problems",
  onBack,
  onEdit,
  onLogReview,
  onDelete,
  onRefresh,
}: ProblemNotesHeaderProps) {
  const [refreshing, setRefreshing] = useState(false);
  const latestReview = reviews.at(-1) ?? null;
  const performance = latestPerformance(reviews);
  const reviewCount = scheduling?.reviewCount ?? reviews.length;
  const lastReviewedAt = latestReview?.reviewedAt ?? scheduling?.lastReviewedAt ?? null;
  const runtime = performance
    ? [
        performance.runtimeMs === null ? null : `${performance.runtimeMs} ms`,
        performance.memoryMb === null ? null : `${performance.memoryMb} MB`,
      ]
        .filter(Boolean)
        .join(" · ")
    : null;

  return (
    <header className="problem-notes-header">
      <button className="problem-notes-header__back" type="button" onClick={onBack}>
        ← {backLabel}
      </button>

      <div className="problem-notes-header__title-row">
        <h1>{problem.title}</h1>
        <div className="problem-notes-header__actions">
          {onPractice && <Button onClick={onPractice}>Practice now</Button>}
          <ExternalLinkButton className="ui-button ui-button--outline" url={problem.url}>
            Open on LeetCode ↗
          </ExternalLinkButton>
          <NoteActions>
            <Button variant="ghost" onClick={onLogReview}>
              Log review
            </Button>
            <Button variant="ghost" onClick={onEdit}>
              Edit problem
            </Button>
            <Button
              variant="ghost"
              aria-label="Refresh problem"
              title="Reload this problem's schedule and reviews"
              disabled={refreshing}
              onClick={() => {
                setRefreshing(true);
                void Promise.resolve(onRefresh()).finally(() => setRefreshing(false));
              }}
            >
              ↻ Refresh
            </Button>
            <DeleteProblemAction title={problem.title} onDelete={onDelete} />
          </NoteActions>
        </div>
      </div>

      <dl className="problem-notes-header__metadata">
        <dt className="notes-hidden-label">Difficulty</dt>
        <dd>
          <DifficultyText difficulty={problem.difficulty} />
        </dd>
        {problem.tags.length > 0 && (
          <>
            <dt className="notes-hidden-label">Tags</dt>
            <dd className="problem-notes-header__categories">
              {problem.tags.map((tag) => (
                <span key={tag} className="problem-notes-header__chip">
                  {tag}
                </span>
              ))}
            </dd>
          </>
        )}
        {scheduling && (
          <>
            <dt>Next review</dt>
            <dd className="problem-notes-header__next">{formatDueDate(scheduling.dueAt)}</dd>
          </>
        )}
        <dt className="notes-hidden-label">Last review</dt>
        <dd className="problem-notes-header__mono">
          {lastReviewedAt
            ? `${formatNoteDate(lastReviewedAt)} · scored ${latestReview?.score ?? "–"} · ${reviewCount} ${reviewCount === 1 ? "rep" : "reps"}`
            : "Not reviewed yet"}
        </dd>
        {runtime && (
          <>
            <dt>Runtime</dt>
            <dd className="problem-notes-header__mono">{runtime}</dd>
          </>
        )}
      </dl>
    </header>
  );
}
