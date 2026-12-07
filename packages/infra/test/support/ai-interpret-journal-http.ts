import type { AiInterpretContext } from "@erp/core/application";
import { afterEach } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { copilotPort, recordingPort, type AiCall } from "./ai-intent.ts";
import { settlementIntentFixture } from "./ai-intent-settlement.ts";
import { trackSqliteConnections } from "./company-db-snapshot.ts";
import { httpCall } from "./textbook-http.ts";

// AI-14 (D981) HTTP test harness: company AI over the settlement fixture, behind a recording
// demo adapter or a copilot port whose wire payload is kept.
const modes = {
  demo() {
    const recorded = recordingPort(new DemoAiAdapter());
    return { ...recorded, provider: "demo" as const, sent: () => recorded.calls.at(-1) };
  },
  copilot() {
    const copilot = copilotPort("Synthetic interpretation.");
    const recorded = recordingPort(copilot.port);
    return { ...recorded, provider: "copilot" as const, sent: copilot.payload };
  },
};

/** Registers the file's cleanup and returns `start(mode)`, one fixture per test. */
export function journalInterpretHarness() {
  let fixture: Awaited<ReturnType<typeof settlementIntentFixture>> | undefined;
  let tracking: { stop(): void } | undefined;
  afterEach(async () => {
    await fixture?.close();
    tracking?.stop();
    fixture = tracking = undefined;
  });
  return async function start(mode: keyof typeof modes = "demo") {
    tracking = trackSqliteConnections();
    const adapter = modes[mode]();
    fixture = await settlementIntentFixture(adapter.port, adapter.provider);
    return { target: fixture, adapter, call: httpCall(fixture.base) };
  };
}

export const sentContext = (adapter: { calls: AiCall[] }) =>
  adapter.calls.at(-1)?.context as Extract<AiInterpretContext, { scope: "journalEntry" }>;

export const account = (code: string, name: string, debit: string, credit: string) => ({
  code,
  name,
  debit,
  credit,
});
