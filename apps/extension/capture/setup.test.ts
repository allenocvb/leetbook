import { expect, it, vi } from "vitest";

it("opens setup on first install only and checks for submissions after pairing", async () => {
  const installed = vi.fn(),
    changed = vi.fn(),
    openOptionsPage = vi.fn();
  const get = vi.fn(async (_key: string) => ({}));
  vi.stubGlobal("defineBackground", (setup: () => void) => setup);
  vi.stubGlobal("browser", {
    storage: { local: { get, set: vi.fn() }, onChanged: { addListener: changed } },
    runtime: {
      onInstalled: { addListener: installed },
      openOptionsPage,
      onMessage: { addListener: vi.fn() },
    },
    alarms: { create: vi.fn(), onAlarm: { addListener: vi.fn() } },
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({ ok: true })),
  );
  try {
    const worker = await import("../entrypoints/background.js");
    (worker.default as unknown as () => void)();
    const onInstall = installed.mock.calls[0]?.[0];
    onInstall({ reason: "update" });
    expect(openOptionsPage).not.toHaveBeenCalled();
    onInstall({ reason: "install" });
    expect(openOptionsPage).toHaveBeenCalledOnce();
    changed.mock.calls[0]?.[0]({ "leetbook-pairing": {} }, "local");
    await vi.waitFor(() =>
      expect(get.mock.calls.filter((args) => args[0] === "leetbook-pairing")).toHaveLength(2),
    );
  } finally {
    vi.unstubAllGlobals();
  }
});
