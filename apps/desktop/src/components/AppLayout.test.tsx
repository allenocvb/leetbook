import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "../App.js";
import { makeDb, seed } from "../test-utils.js";
import { NAV_ITEMS } from "./Sidebar.js";

async function renderApp({ skipIntro = true }: { skipIntro?: boolean } = {}) {
  const db = await makeDb();
  await seed(db, [
    // reviewed long ago with a failing score → due now
    {
      slug: "old-fail",
      title: "Old Fail",
      tags: ["Array"],
      scores: [0],
      firstReviewedAt: "2026-01-01T00:00:00.000Z",
    },
    { slug: "untouched", title: "Untouched", tags: ["Graphs"] },
  ]);
  render(<App db={db} />);

  if (skipIntro) {
    await userEvent.click(await screen.findByRole("button", { name: "Le(e)t's Code" }));
    await waitFor(() => expect(screen.getByText("Old Fail")).toBeInTheDocument());
  }
}

describe("App shell", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("opens the intro only on first launch with live counts", async () => {
    await renderApp({ skipIntro: false });

    expect(screen.getByRole("heading", { name: "LeetBook" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("2 problems · 2 ready today")).toBeInTheDocument());

    await userEvent.click(screen.getByRole("button", { name: "Le(e)t's Code" }));
    expect(screen.getByRole("heading", { name: "Today" })).toBeInTheDocument();

    cleanup();
    await renderApp({ skipIntro: false });
    expect(screen.getByRole("heading", { name: "Today" })).toBeInTheDocument();
  });

  it("renders the sidebar with every nav item", async () => {
    await renderApp();
    for (const item of NAV_ITEMS) {
      expect(
        screen.getByRole("button", { name: new RegExp("^" + item.label) }),
      ).toBeInTheDocument();
    }
  });

  it("starts on Today and shows live counts", async () => {
    await renderApp();
    expect(screen.getByRole("heading", { name: "Today" })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Problems 2/ })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Today 2/ })).toBeInTheDocument();
    });
    expect(screen.queryByText("Listener offline")).not.toBeInTheDocument();
  });

  it("filters the table from sidebar categories and clears on a second click", async () => {
    await renderApp();
    const category = await screen.findByRole("button", { name: "Array 1" });

    await userEvent.click(category);
    expect(screen.getByText("Old Fail")).toBeInTheDocument();
    expect(screen.queryByText("Untouched")).not.toBeInTheDocument();
    expect(category).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(category);
    await waitFor(() => expect(screen.getByText("Untouched")).toBeInTheDocument());
    expect(category).toHaveAttribute("aria-pressed", "false");
  });

  it("keeps category filtering inside the Today view", async () => {
    await renderApp();
    await userEvent.click(screen.getByRole("button", { name: /Today/ }));
    await userEvent.click(await screen.findByRole("button", { name: "Graphs 1" }));

    expect(screen.getByText("Untouched")).toBeVisible();
    expect(screen.queryByText("Old Fail")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Start review" }));
    expect(await screen.findByRole("heading", { name: "Untouched" })).toBeVisible();
    expect(screen.getByText("1 of 1")).toBeVisible();
  });

  it("keeps scheduled reviews available at a zero new limit", async () => {
    localStorage.setItem("leetbook.daily-new-limit", "0");
    await renderApp();
    expect(screen.queryByText("Untouched")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /Problems 2/ }));
    await userEvent.click(await screen.findByRole("button", { name: "Open notes for Untouched" }));
    await userEvent.click(await screen.findByRole("button", { name: "Practice now" }));
    expect(await screen.findByText("1 of 1")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Untouched" })).toBeVisible();
  });

  it("switches between Problems and Today without duplicate tabs", async () => {
    await renderApp();
    await userEvent.click(screen.getByRole("button", { name: /Problems 2/ }));
    expect(screen.getByRole("heading", { name: "Problems" })).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: /Today 2/ }));
    expect(screen.getByRole("heading", { name: "Today" })).toBeVisible();
    expect(screen.queryByRole("tab")).toBeNull();
  });

  it("opens problem notes in the flush scrolling pane", async () => {
    await renderApp();
    await userEvent.click(screen.getByRole("button", { name: "Open notes for Old Fail" }));

    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Old Fail" })).toBeInTheDocument(),
    );
    expect(document.querySelector(".app-layout__main")).toHaveClass("app-layout__main--flush");
    expect(document.querySelector(".problem-notes-page__content")).toBeInTheDocument();
  });

  it("navigates to the review session, which picks up the due problem", async () => {
    await renderApp();
    await userEvent.click(screen.getByRole("button", { name: /Start review/ }));
    await waitFor(() => expect(screen.getByText("1 of 2")).toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "Old Fail" })).toBeInTheDocument();
    expect(document.querySelector(".app-layout__main")).toHaveClass("app-layout__main--flush");
  });

  it("opens the current problem notes from the review session", async () => {
    await renderApp();
    await userEvent.click(screen.getByRole("button", { name: /Start review/ }));
    await waitFor(() => expect(screen.getByText("1 of 2")).toBeInTheDocument());

    await userEvent.click(screen.getByRole("button", { name: "Show my notes" }));

    await waitFor(() =>
      expect(document.querySelector(".problem-notes-page__content")).toBeVisible(),
    );
    expect(screen.getByRole("heading", { name: "Old Fail" })).toBeInTheDocument();
  });

  it("has no Capture nav item — its state and setup live in Settings", async () => {
    await renderApp();
    expect(screen.queryByRole("button", { name: /Capture/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /Settings/ }));
    expect(screen.getByText("Set up automatic capture")).toBeInTheDocument();
    expect(screen.getByText("Listener")).toBeInTheDocument();
    expect(screen.getByText("Paired extension")).toBeInTheDocument();
  });

  it("navigates to the final settings cards", async () => {
    await renderApp();
    await userEvent.click(screen.getByRole("button", { name: /Settings/ }));

    expect(screen.getByRole("heading", { name: "Settings" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Scheduling" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Data" })).not.toBeInTheDocument();
  });
});
