import type { AiInterpretContext } from "@erp/core/application";
import {
  inventoryCountPreviewSchema,
  inventoryCountSchema,
} from "@erp/core/contracts/inventory-counts";
import { fa2Merchandising } from "@erp/core/textbook";
import { afterEach } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "./ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "./ai-intent.ts";
import { interpretBody } from "./ai-interpret.ts";
import { trackSqliteConnections } from "./company-db-snapshot.ts";
import { type Call, httpCall } from "./textbook-http.ts";
import { setupTradeCompany } from "./textbook-trade.ts";
import { runTradeSteps } from "./textbook-trade-steps.ts";

// AI-15 (D995) HTTP test harness: the AI fixture behind a recording demo adapter or a copilot port
// whose wire payload is kept, with FA-2's merchandising company posted as FA2.
export const FA2 = "FA2";
export const NOTEBOOK = "NOTEBOOK";
const { month } = fa2Merchandising.company;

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

/** The interpret request for one product; `scope` adds to or replaces the inventoryItem scope. */
export const inventoryBody = (product: string, scope: object = {}, overrides: object = {}) =>
  interpretBody({
    company: FA2,
    month,
    scope: { kind: "inventoryItem", product, ...scope },
    ...overrides,
  });

/** Registers the file's cleanup and returns `start(mode)`: a fixture with FA-2 posted as FA2. */
export function inventoryInterpretHarness() {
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
    const call = httpCall(fixture.base);
    await setupTradeCompany(call, FA2, fa2Merchandising);
    await runTradeSteps(call, FA2, fa2Merchandising);
    return { target: fixture, adapter, call };
  };
}

export const sentContext = (adapter: { calls: AiCall[] }) =>
  adapter.calls.at(-1)?.context as Extract<AiInterpretContext, { scope: "inventoryItem" }>;

const COUNTS = "/api/v1/trade/inventory-counts";
/**
 * Submits and approves count `countId` on 2026-01-31 over the stocktake routes: NOTEBOOK counted at
 * 61 of 60, a surplus of 1 at 10.00. Returns the count's id and its assigned number.
 */
export async function postNotebookSurplus(call: Call, countId: string) {
  const line = { product: NOTEBOOK, countedQuantity: "61", surplusCost: "10.00" };
  const submitted = await call("POST", COUNTS, {
    company: FA2,
    countId,
    countDate: "2026-01-31",
    note: "",
    lines: [line],
  });
  const approval = { company: FA2, accountingDate: "2026-01-31", acknowledgeSimulated: true };
  const preview = await call("POST", `${COUNTS}/${countId}/approve/preview`, approval);
  const { fingerprint } = inventoryCountPreviewSchema.parse(preview);
  await call("POST", `${COUNTS}/${countId}/approve`, { ...approval, fingerprint });
  return { countId, number: inventoryCountSchema.parse(submitted).number };
}
