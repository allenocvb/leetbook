import type { SqlExecutor } from "../db/executor.js";
import { listDesignTableRows } from "./designTable.js";
import { listTableRows } from "./table.js";

/** Scheduled reviews are never capped. Both subjects share the remaining first reviews. */
export async function listToday(db: SqlExecutor, now: Date, limit: number) {
  const midnight = new Date(now);
  midnight.setHours(0, 0, 0, 0);
  const tomorrow = new Date(midnight);
  tomorrow.setDate(midnight.getDate() + 1);
  const [all, topics, fresh] = await Promise.all([
    listTableRows(db),
    listDesignTableRows(db),
    db.select<{ kind: string; id: string }>(
      `
      WITH items AS (
        SELECT 'problem' AS kind, p.id, p.created_at, MIN(r.reviewed_at) AS started
        FROM problems p LEFT JOIN reviews r ON p.id=r.problem_id GROUP BY p.id
        UNION ALL
        SELECT 'topic', t.id, t.created_at, MIN(r.reviewed_at)
        FROM design_topics t LEFT JOIN design_reviews r ON t.id=r.topic_id GROUP BY t.id
      )
      SELECT kind,id FROM items WHERE started IS NULL ORDER BY created_at,kind,id
      LIMIT MAX(0, ? - (SELECT COUNT(*) FROM items WHERE started >= ? AND started < ?))
    `,
      [limit, midnight.toISOString(), tomorrow.toISOString()],
    ),
  ]);
  const selected = new Set(fresh.map((row) => row.kind + row.id));
  const instant = now.toISOString();
  function include(next: string | null, key: string) {
    return next === null ? selected.has(key) : next <= instant;
  }
  function byDue(a: { nextReview: string | null }, b: { nextReview: string | null }) {
    return (a.nextReview ?? "Z").localeCompare(b.nextReview ?? "Z");
  }
  return {
    all,
    problems: all.filter((row) => include(row.nextReview, "problem" + row.problemId)).sort(byDue),
    topics: topics.filter((row) => include(row.nextReview, "topic" + row.topicId)).sort(byDue),
  };
}
