import { useState } from "react";
import type { CaptureRuntime } from "../../capture/useCaptureListener.js";
import { Button } from "../ui/Button.js";

export interface ConnectionCardProps {
  capture: CaptureRuntime;
}

function formatCapture(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "recently";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function ConnectionCard({ capture }: ConnectionCardProps) {
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const listenerReady = capture.listener.state === "listening";
  const extensionReported = listenerReady && capture.queued !== null;
  const [expanded, setExpanded] = useState(false);
  const action = extensionReported ? "Manage" : listenerReady ? "Set up" : "Help";
  const regenerate = async () => {
    setPending(true);
    setMessage(null);
    const succeeded = await capture.regenerateToken();
    setPending(false);
    setConfirming(false);
    if (succeeded) setExpanded(false);
    setMessage(
      succeeded
        ? "Disconnected. Press Connect in the extension to pair again."
        : "The extension could not be disconnected.",
    );
  };

  return (
    <section className="settings-card" aria-labelledby="connection-heading">
      <div className="settings-row">
        <div>
          <h2 id="connection-heading">Browser extension</h2>
          <p>
            {extensionReported
              ? "Extension connected"
              : "Save accepted LeetCode and NeetCode submissions automatically."}
          </p>
          {extensionReported && capture.lastCapture && (
            <p>
              Last saved {capture.lastCapture.title} ·{" "}
              {formatCapture(capture.lastCapture.reviewedAt)}
            </p>
          )}
          {extensionReported && !!capture.queued && <p>{capture.queued} waiting to sync</p>}
        </div>
        <Button
          variant="outline"
          aria-expanded={expanded}
          onClick={() => {
            setConfirming(false);
            setExpanded(!expanded);
          }}
        >
          {expanded ? "Close" : action}
        </Button>
      </div>
      {expanded && (
        <div className="settings-connection__setup">
          {extensionReported ? (
            confirming ? (
              <div className="settings-token__confirm">
                Disconnect the extension?
                <Button variant="ghost" onClick={() => setConfirming(false)} disabled={pending}>
                  Cancel
                </Button>
                <Button variant="outline" onClick={() => void regenerate()} disabled={pending}>
                  {pending ? "Disconnecting…" : "Confirm"}
                </Button>
              </div>
            ) : (
              <Button variant="outline" onClick={() => setConfirming(true)}>
                Disconnect
              </Button>
            )
          ) : listenerReady ? (
            <>
              <p className="settings-connection__setup-title">Set up automatic capture</p>
              <ol>
                <li>
                  Install LeetBook Capture in Chrome. If installed, open the extension’s Options
                  page.
                </li>
                <li>Choose Connect to LeetBook in Chrome.</li>
                <li>Check that both codes match, then approve the request here.</li>
              </ol>
              <p className="settings-note">
                If LeetBook is closed, Chrome keeps your submissions until you reopen it.
              </p>
            </>
          ) : (
            <p className="settings-note">
              {capture.pairingError ??
                (capture.listener.state === "checking"
                  ? "Checking connection…"
                  : "Automatic capture is unavailable. Close other copies of LeetBook and restart this one.")}
            </p>
          )}
        </div>
      )}
      {message && (
        <p className="settings-note" role="status">
          {message}
        </p>
      )}
    </section>
  );
}
