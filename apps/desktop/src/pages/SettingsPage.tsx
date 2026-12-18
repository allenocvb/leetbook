import { useState } from "react";
import type { CaptureRuntime } from "../capture/useCaptureListener.js";
import { AiCard } from "../components/settings/AiCard.js";
import { ConnectionCard } from "../components/settings/ConnectionCard.js";
import { SchedulingCard } from "../components/settings/SchedulingCard.js";
import { readDailyNewLimit, writeDailyNewLimit } from "../settings/preferences.js";
import "./SettingsPage.css";

export interface SettingsPageProps {
  capture: CaptureRuntime;
  onChanged?: () => void;
}

export function SettingsPage({ capture, onChanged }: SettingsPageProps) {
  const [manageAI, setManageAI] = useState(false);
  const [dailyNewLimit, setDailyNewLimit] = useState(readDailyNewLimit);

  const changeDailyNewLimit = (value: number) => {
    setDailyNewLimit(writeDailyNewLimit(value));
    onChanged?.();
  };
  return (
    <div className="settings-page">
      <div className="settings-page__content">
        <header className="settings-page__header">
          <h1>Settings</h1>
        </header>
        <div className="settings-page__cards">
          <SchedulingCard
            dailyNewLimit={dailyNewLimit}
            onChangeDailyNewLimit={changeDailyNewLimit}
          />
          <ConnectionCard capture={capture} />
          <section className="settings-card" aria-labelledby="ai-features">
            <div className="settings-row">
              <div>
                <h2 id="ai-features">AI features</h2>
                <p>Generate questions and grade written answers for System Design.</p>
              </div>
              <button
                type="button"
                className="ui-button ui-button--outline"
                aria-expanded={manageAI}
                onClick={() => setManageAI(!manageAI)}
              >
                {manageAI ? "Close" : "Manage AI"}
              </button>
            </div>
            {manageAI && <AiCard />}
          </section>
        </div>
      </div>
    </div>
  );
}
