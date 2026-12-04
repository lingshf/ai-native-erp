import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { AiPort } from "@erp/core/application";
import { InventoryCountService } from "@erp/core/application/inventory-counts";
import { aiIntentRedirects } from "@erp/core/contracts/ai-intent";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import {
  snapshotCompanyDb,
  trackSqliteConnections,
  writesBetween,
} from "../support/company-db-snapshot.ts";
import { askIntent, intentBody, type IntentFixture } from "../support/ai-intent.ts";
import { countFixture, directSubmitIssues, scripted } from "../support/ai-intent-count.ts";

// AI-11 AC3/AC4/AC6 (D881): a rejected count keeps the direct submit's path, code and reason; a
// workflow prompt is redirected; neither previews a number nor writes.
let tracker: ReturnType<typeof trackSqliteConnections>;
let fixture: IntentFixture | undefined;
beforeEach(() => {
  tracker = trackSqliteConnections();
});
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
  tracker.stop();
  vi.restoreAllMocks();
});

async function seeded(port: AiPort, provider: "copilot" | "demo") {
  fixture = await countFixture(port, provider);
  return fixture;
}
async function unchanged<T>(target: IntentFixture, work: () => Promise<T>) {
  const before = snapshotCompanyDb(target.filename);
  const result = await work();
  expect(writesBetween(before, snapshotCompanyDb(target.filename)), "the intent wrote").toEqual({
    contentChanged: false,
    connectionsWithChanges: 0,
  });
  return result;
}
const counted = (product: string, countedQuantity = "1") => ({ product, countedQuantity });

/** The lines and, for a product refusal, the product state both answers carry (D887). */
const rejected = {
  "a service product": { lines: [counted("SVC")], state: "notStock" },
  "an inactive product": { lines: [counted("ZOLD")], state: "inactive" },
  "an unknown product": { lines: [counted("NOPE")], state: "unknown" },
  "a duplicated product": { lines: [counted("P"), counted("Q"), counted("P", "2")], state: null },
  "a malformed quantity": { lines: [counted("P", "8.1234567")], state: null },
} as const;

it.each(Object.keys(rejected) as (keyof typeof rejected)[])(
  "refuses %s with the direct submit's issue and reason, without a write (AC3/AC6)",
  async (name) => {
    const { lines, state } = rejected[name];
    const target = await seeded(scripted({ kind: "count", lines, explanation: "盘点" }), "copilot");
    const result = await unchanged(target, () => askIntent(target, intentBody("盘点")));
    const direct = await directSubmitIssues(target, [...lines]);
    if (result.status !== "invalid") throw new Error(JSON.stringify(result));
    expect(result.kind).toBe("count");
    expect(result.issues.map(({ path, code }) => ({ path, code }))).toEqual(direct.issues);
    const reason = "INVENTORY_COUNT_PRODUCT_INVALID";
    const params = state && { reason, productState: state };
    expect(result.issues[0]?.params).toEqual(params ?? undefined);
    expect(direct.params).toMatchObject(params ?? {});
  },
  60_000,
);

it("refuses 21 lines as a parse error before any preview (AC3)", async () => {
  const lines = Array.from({ length: 21 }, () => counted("P"));
  // The intent binds the method when the fixture is built, so the spy goes on the prototype first.
  const preview = vi.spyOn(InventoryCountService.prototype, "previewDraft");
  const target = await seeded(scripted({ kind: "count", lines, explanation: "盘点" }), "copilot");
  expect(await unchanged(target, () => askIntent(target, intentBody("盘点")))).toEqual({
    status: "invalid",
    kind: "count",
    issues: [{ path: ["lines"], code: "invalid" }],
  });
  expect(preview).not.toHaveBeenCalled();
}, 60_000);

const workflow = ["提交盘点", "审批盘点单", "Submit the stocktake", "Approve the count"];
it.each(workflow)(
  "redirects %s to the counts page without a preview or write (AC4/AC6)",
  async (prompt) => {
    const preview = vi.spyOn(InventoryCountService.prototype, "previewDraft");
    const target = await seeded(new DemoAiAdapter(), "demo");
    const language = /[\u4e00-\u9fff]/u.test(prompt) ? "zh" : "en";
    expect(await unchanged(target, () => askIntent(target, intentBody(prompt)))).toEqual({
      status: "unsupported",
      reason: aiIntentRedirects[language].countWorkflow,
    });
    expect(preview).not.toHaveBeenCalled();
  },
  60_000,
);

// AC4: the stocktake prompts AI-07 redirected are count candidates now (moved from AI-07 AC4).
const stocktakes = [
  "月末盘点库存",
  "Run the month-end stocktake",
  "Stocktake the goods from purchase order PO-1",
  "按采购订单 PO-1 盘点到货",
];
it.each(stocktakes)(
  "drafts a count for %s (AC4)",
  async (prompt) => {
    const target = await seeded(new DemoAiAdapter(), "demo");
    const result = await unchanged(target, () => askIntent(target, intentBody(prompt)));
    expect(result).toMatchObject({
      status: "candidate",
      kind: "count",
      draft: { countDate: "2026-01-31", lines: [{ product: "P" }] },
    });
  },
  60_000,
);
