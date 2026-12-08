// GL-COST-01..03 `costingPosting` interpretation tests: the AI HTTP fixture with the six role
// accounts in company AI, over the demo adapter or a recorded Copilot port, closed after each test.
import { afterEach } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "./ai-http.ts";
import { copilotPort, recordingPort } from "./ai-intent.ts";
import { trackSqliteConnections } from "./company-db-snapshot.ts";
import { costingRequest, saveRoleAccounts } from "./costing-posting-ledger.ts";

const modes = {
  demo() {
    return { ...recordingPort(new DemoAiAdapter()), provider: "demo" as const };
  },
  copilot() {
    const copilot = copilotPort("Synthetic interpretation.");
    const recorded = recordingPort(copilot.port);
    return { ...recorded, provider: "copilot" as const, sent: copilot.payload };
  },
};

/** Registers the cleanup and returns `start`, which opens a fixture over the chosen adapter. */
export function useCostingAi() {
  let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
  let tracking: { stop(): void } | undefined;
  afterEach(async () => {
    await fixture?.close();
    tracking?.stop();
    fixture = tracking = undefined;
  });
  return async function start(mode: keyof typeof modes = "demo") {
    tracking = trackSqliteConnections();
    const adapter = modes[mode]();
    fixture = await aiHttpFixture(adapter.port, adapter.provider);
    await saveRoleAccounts(fixture.master, "AI");
    return { target: fixture, adapter };
  };
}

export const costingAiBody = (inputs: object = costingRequest(), question?: string) => ({
  company: "AI",
  month: "2026-11",
  scope: { kind: "costingPosting", inputs },
  teaching: true,
  language: "zh",
  ...(question ? { question } : {}),
});

export const costingAiLine = (side: "debit" | "credit", amount: string, category: string) => ({
  side,
  amount,
  category,
});
