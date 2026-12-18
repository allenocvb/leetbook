import { useEffect, useState } from "react";
import { type ApiKeyStore, createApiKeyStore, maskKey } from "../../ai/apiKeyStore.js";
import { Button } from "../ui/Button.js";
import "../problem/ProblemForm.css";

export interface AiCardProps {
  /** Injected in tests; defaults to the real keychain-backed store. */
  store?: ApiKeyStore;
  onSaved?: () => void;
}

/**
 * Where the AI quiz is turned on, and where the honest disclosure lives.
 *
 * Off unless a key is set, so the app ships doing nothing over the network. The wording says
 * plainly that notes are sent to Anthropic when questions are generated — the rest of the
 * product promises local-first, and this is the one place that stops being literally true.
 */
export function AiCard({ store, onSaved }: AiCardProps) {
  const [keyStore] = useState<ApiKeyStore>(() => store ?? createApiKeyStore());
  const [stored, setStored] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void keyStore
      .load()
      .then((key) => {
        if (live) setStored(key);
      })
      .catch(() => {
        if (live) setMessage("Could not read the keychain.");
      });
    return () => {
      live = false;
    };
  }, [keyStore]);

  const save = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await keyStore.save(draft);
      setStored(draft.trim() === "" ? null : draft.trim());
      setDraft("");
      setMessage("Key saved to your keychain.");
      onSaved?.();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  };

  const clear = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await keyStore.clear();
      setStored(null);
      setMessage("Key removed.");
    } catch {
      setMessage("Could not remove the key. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="problem-form settings-connection__setup">
      <p className="settings-note">{stored ? "On — a key is set" : "Off — no key set"}</p>
      {stored && <span className="settings-note">{maskKey(stored)}</span>}
      <p className="settings-note">
        Generating questions sends the topic title, prompt and notes to Anthropic. Optional grading
        sends questions, reference answers and your written answers. API charges may apply.
        Self-rating works offline.
      </p>
      <p className="settings-note">
        {keyStore.available
          ? "Your key is stored in your OS keychain."
          : "Unavailable outside the desktop app"}
      </p>
      {keyStore.available && (
        <>
          <label className="problem-form__label" htmlFor="ai-key">
            Anthropic API key
          </label>
          <input
            id="ai-key"
            className="problem-form__control"
            type="password"
            autoComplete="off"
            placeholder={stored ? "Enter a new key to replace it" : "sk-ant-…"}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <div className="problem-form__actions">
            {stored && (
              <Button variant="ghost" disabled={busy} onClick={() => void clear()}>
                Remove key
              </Button>
            )}
            <Button disabled={busy || draft.trim() === ""} onClick={() => void save()}>
              {busy ? "Saving…" : "Save key"}
            </Button>
          </div>
        </>
      )}

      {message && (
        <p className="settings-note" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
