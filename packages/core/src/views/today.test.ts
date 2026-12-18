import { expect, it } from "vitest";
import { createTestDb } from "../db/test-helpers.js";
import {
  applyDesignReview,
  applyReview,
  createDesignTopicsRepo,
  createProblemsRepo,
  listToday,
  migrate,
} from "../index.js";

it("shares first reviews across subjects, resets at local midnight and never caps due items", async () => {
  const db = createTestDb();
  try {
    await migrate(db);
    const now = new Date(2026, 10, 1, 17);
    const earlier = new Date(2026, 9, 1);
    const add = (slug: string) =>
      createProblemsRepo(db).upsertBySlug(
        {
          slug,
          title: slug,
          url: "https://leetcode.com/problems/" + slug + "/",
          tags: [],
          difficulty: "easy",
        },
        now,
      );
    const old = await add("old");
    await applyReview(db, { problemId: old.id, score: 0 }, earlier);
    const topic = await createDesignTopicsRepo(db).add(
      { title: "Design", prompt: "", tags: [] },
      earlier,
    );
    await add("new");
    const today = await listToday(db, now, 1);
    expect(today.problems.map((p) => p.title)).toEqual(["old"]);
    expect(today.topics.map((t) => t.title)).toEqual(["Design"]);
    await applyDesignReview(db, { topicId: topic.id, score: 5 }, now);
    await applyReview(db, { problemId: old.id, score: 5 }, now);
    expect((await listToday(db, now, 1)).problems).toEqual([]);
    expect((await listToday(db, now, 2)).problems.map((p) => p.title)).toEqual(["new"]);
    expect((await listToday(db, new Date(2026, 10, 2), 1)).problems.map((p) => p.title)).toEqual([
      "new",
    ]);
    expect((await listToday(db, new Date(2027, 0, 1), 0)).topics).toHaveLength(1);
  } finally {
    db.raw.close();
  }
});
