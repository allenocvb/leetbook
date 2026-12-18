import type { SqlExecutor } from "@leetbook/core";
import { useCallback, useEffect, useState } from "react";
import { type CaptureRuntime, useCaptureListener } from "./capture/useCaptureListener.js";
import { AppLayout } from "./components/AppLayout.js";
import type { ViewId } from "./components/Sidebar.js";
import { PairApprovalDialog } from "./components/settings/PairApprovalDialog.js";

import { IntroScreen } from "./components/window/IntroScreen.js";
import { DbProvider } from "./db/DbContext.js";
import { useCounts } from "./hooks/useCounts.js";
import { AllProblemsPage } from "./pages/AllProblemsPage.js";
import { DesignReviewSessionPage } from "./pages/DesignReviewSessionPage.js";
import { DesignTopicNotesPage } from "./pages/DesignTopicNotesPage.js";
import { DesignTopicsPage } from "./pages/DesignTopicsPage.js";
import { DueTodayPage } from "./pages/DueTodayPage.js";
import { FilesPage } from "./pages/FilesPage.js";
import { ProblemNotesPage } from "./pages/ProblemNotesPage.js";
import { ReviewSessionPage } from "./pages/ReviewSessionPage.js";
import { SettingsPage } from "./pages/SettingsPage.js";

export function App({ db }: { db: SqlExecutor }) {
  return (
    <DbProvider db={db}>
      <Shell />
    </DbProvider>
  );
}

/** The launch intro, a sidebar view, or one subject's notes page. */
type Route =
  | { view: "intro" }
  | { view: ViewId }
  | { view: "problem"; problemId: string; from: ViewId }
  | { view: "design-topic"; topicId: string }
  | { view: "review"; ids: string[]; from: ViewId }
  | { view: "design-review"; topicId?: string; from: ViewId };

function initialRoute(): Route {
  try {
    if (localStorage.getItem("leetbook.started")) return { view: "due-today" };
  } catch {}
  return { view: "intro" };
}

function Shell() {
  const [route, setRoute] = useState<Route>(initialRoute);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [captureTick, setCaptureTick] = useState(0);
  const refresh = useCallback(() => setCaptureTick((tick) => tick + 1), []);
  const capture = useCaptureListener(refresh);
  const counts = useCounts(route, captureTick);
  useEffect(() => {
    const timer = window.setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [refresh]);
  const total = counts.due + counts.designDue;
  if (route.view === "intro") {
    return (
      <>
        {capture.pairPrompt && (
          <PairApprovalDialog prompt={capture.pairPrompt} onResolve={capture.resolvePairing} />
        )}
        <IntroScreen
          problemCount={counts.all}
          dueCount={total}
          onStart={() => {
            try {
              localStorage.setItem("leetbook.started", "1");
            } catch {}
            setRoute({ view: "due-today" });
          }}
        />
      </>
    );
  }

  const activeView =
    "from" in route ? route.from : route.view === "design-topic" ? "system-design" : route.view;
  const openProblem = (problemId: string) =>
    setRoute({ view: "problem", problemId, from: activeView });
  const pickCategory = (category: string) => {
    setActiveCategory((current) => (current === category ? null : category));
    setRoute({ view: activeView === "due-today" ? "due-today" : "all-problems" });
  };

  return (
    <AppLayout
      activeView={activeView}
      onNavigate={(view) => {
        setActiveCategory(null);
        setRoute({ view });
      }}
      counts={{ "all-problems": counts.all, "due-today": total }}
      categories={counts.categories}
      activeCategory={activeCategory}
      onPickCategory={pickCategory}
      flushMain
    >
      {capture.pairPrompt && (
        <PairApprovalDialog prompt={capture.pairPrompt} onResolve={capture.resolvePairing} />
      )}
      <Page
        route={route}
        refreshKey={captureTick}
        designDue={counts.designDue}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        onReview={(ids) => setRoute({ view: "review", ids, from: activeView })}
        onChanged={refresh}
        onOpenProblem={openProblem}
        onOpenTopic={(topicId) => setRoute({ view: "design-topic", topicId })}
        onStartDesignReview={(topicId) =>
          setRoute({ view: "design-review", from: activeView, ...(topicId ? { topicId } : {}) })
        }
        onBack={() => setRoute({ view: activeView })}
        capture={capture}
      />
    </AppLayout>
  );
}

function Page({
  route,
  refreshKey,
  designDue,
  activeCategory,
  onCategoryChange,
  onReview,
  onChanged,
  onOpenProblem,
  onOpenTopic,
  onStartDesignReview,
  onBack,
  capture,
}: {
  route: Route;
  refreshKey: number;
  designDue: number;
  activeCategory: string | null;
  onCategoryChange: (category: string | null) => void;
  onReview: (ids: string[]) => void;
  onChanged: () => void;
  onOpenProblem: (id: string) => void;
  onOpenTopic: (id: string) => void;
  onStartDesignReview: (id?: string) => void;
  onBack: () => void;

  capture: CaptureRuntime;
}) {
  switch (route.view) {
    case "problem":
      return (
        <ProblemNotesPage
          problemId={route.problemId}
          onBack={onBack}
          backLabel={route.from === "due-today" ? "Today" : "Problems"}
          onPractice={() => onReview([route.problemId])}
        />
      );
    case "all-problems":
      return (
        <AllProblemsPage
          onOpenProblem={onOpenProblem}
          onChanged={onChanged}
          category={activeCategory}
          onCategoryChange={onCategoryChange}
          refreshKey={refreshKey}
        />
      );
    case "due-today":
      return (
        <DueTodayPage
          onOpenProblem={onOpenProblem}
          onChanged={onChanged}
          category={activeCategory}
          onCategoryChange={onCategoryChange}
          refreshKey={refreshKey}
          onReview={onReview}
          designDue={designDue}
          onReviewDesign={() => onStartDesignReview()}
        />
      );
    case "review":
      return <ReviewSessionPage ids={route.ids} onExit={onBack} onShowNotes={onOpenProblem} />;
    case "system-design":
      return (
        <DesignTopicsPage
          onOpenTopic={onOpenTopic}
          onChanged={onChanged}
          onReview={designDue ? () => onStartDesignReview() : undefined}
          refreshKey={refreshKey}
        />
      );
    case "design-topic":
      return (
        <DesignTopicNotesPage
          topicId={route.topicId}
          onBack={onBack}
          onPractice={() => onStartDesignReview(route.topicId)}
        />
      );
    case "design-review":
      return (
        <DesignReviewSessionPage
          topicId={route.topicId}
          onExit={onBack}
          onShowNotes={onOpenTopic}
        />
      );
    case "files":
      return <FilesPage />;
    case "settings":
      return <SettingsPage capture={capture} onChanged={onChanged} />;
  }
}
