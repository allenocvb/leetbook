import { MAX_DAILY_NEW_LIMIT } from "../../settings/preferences.js";

export interface SchedulingCardProps {
  dailyNewLimit: number;
  onChangeDailyNewLimit: (value: number) => void;
}

export function SchedulingCard({ dailyNewLimit, onChangeDailyNewLimit }: SchedulingCardProps) {
  return (
    <section className="settings-card" aria-labelledby="scheduling-heading">
      <div className="settings-row">
        <div>
          <h2 id="scheduling-heading">New items per day</h2>
          <p>Problems and design topics share this limit. Scheduled reviews always appear.</p>
        </div>
        <div className="settings-stepper">
          <button
            type="button"
            aria-label="Decrease daily new limit"
            disabled={dailyNewLimit === 0}
            onClick={() => onChangeDailyNewLimit(dailyNewLimit - 1)}
          >
            −
          </button>
          <output aria-label="Daily new limit">{dailyNewLimit}</output>
          <button
            type="button"
            aria-label="Increase daily new limit"
            disabled={dailyNewLimit === MAX_DAILY_NEW_LIMIT}
            onClick={() => onChangeDailyNewLimit(dailyNewLimit + 1)}
          >
            +
          </button>
        </div>
      </div>
    </section>
  );
}
