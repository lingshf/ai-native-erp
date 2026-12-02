import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { AiPort } from "@erp/core/application";
import { aiIntentDemoExamples } from "@erp/core/contracts/ai-intent";
import { tradeInvoiceCommandSchema } from "@erp/core/contracts";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import {
  snapshotCompanyDb,
  trackSqliteConnections,
  writesBetween,
} from "../support/company-db-snapshot.ts";
import {
  askIntent,
  copilotPort,
  intentBody,
  intentFixture,
  postJson,
  type IntentFixture,
} from "../support/ai-intent.ts";

// AI-02 AC1/AC7 (D851): AP and AR candidates complete deterministically, the intent call writes
// nothing, and only the separate manual save changes the company database. Both modes.
let tracker: ReturnType<typeof trackSqliteConnections>;
let fixture: IntentFixture | undefined;
beforeEach(() => {
  tracker = trackSqliteConnections();
});
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
  tracker.stop();
});

const cases = {
  AP: {
    prompt: aiIntentDemoExamples.zh[1],
    party: "V1",
    product: "RENT",
    taxCode: "EXEMPT",
    quantity: "10",
    unitPrice: "20",
  },
  AR: {
    prompt: aiIntentDemoExamples.en[2],
    party: "C1",
    product: "CONSULT",
    taxCode: "VAT",
    quantity: "5",
    unitPrice: "30",
  },
} as const;
type Side = keyof typeof cases;

/** What the model (or the demo script) answers for `side`: the narrow AI-02 invoice shape. */
const narrow = (side: Side) => {
  const { party, product, quantity, unitPrice } = cases[side];
  return JSON.stringify({
    kind: "invoice",
    side,
    party,
    lines: [{ product, quantity, unitPrice }],
  });
};
const ports: Record<"demo" | "copilot", (side: Side) => AiPort> = {
  demo: () => new DemoAiAdapter(),
  copilot: (side) => copilotPort(narrow(side)).port,
};

/** The full AI-02 completion table for one line; `documentId` is the service's fresh UUID. */
function completed(side: Side, documentId: string) {
  const { party, product, taxCode, quantity, unitPrice } = cases[side];
  const date = "2026-01-01";
  return {
    company: "AI",
    documentId,
    side,
    party,
    externalInvoice: `AI-${documentId}`,
    currency: "CNY",
    accountingDate: date,
    documentDate: date,
    taxDate: date,
    orderId: null,
    priceIncludesTax: false,
    rounding: "document",
    headerDimensions: {},
    matchingException: null,
    lines: [
      {
        lineId: "1",
        product,
        taxCode,
        quantity,
        unitPrice,
        discountPercent: "0",
        taxableCharge: "0",
        orderLineId: null,
        dimensions: {},
      },
    ],
  };
}

describe.each(["demo", "copilot"] as const)("AI-02 invoice candidates (%s)", (mode) => {
  it.each(["AP", "AR"] as const)(
    "%s: candidate completes exactly, the intent writes nothing, the manual save writes",
    async (side) => {
      const target = await intentFixture(ports[mode](side), mode);
      fixture = target;
      const a = snapshotCompanyDb(target.filename);
      const result = await askIntent(target, intentBody(cases[side].prompt));
      const b = snapshotCompanyDb(target.filename);

      // Zero writes: A → B (the intent round trip alone).
      expect(writesBetween(a, b), "the intent call wrote to the company database").toEqual({
        contentChanged: false,
        connectionsWithChanges: 0,
      });
      if (result.status !== "candidate" || result.kind !== "invoice")
        throw new Error(JSON.stringify(result));
      expect(result.target).toEqual({ page: "tradeInvoices", side });
      const command = tradeInvoiceCommandSchema.parse(result.command);
      expect(command.documentId).toMatch(/^[0-9a-f-]{36}$/u);
      expect(command).toEqual(completed(side, command.documentId));
      expect(result.preview.journal.journals.length).toBeGreaterThan(0);

      // Save: B → C, a separate manual step with the command exactly as returned.
      const saved = await postJson(target, "/api/v1/trade/invoices", {
        command: result.command,
        fingerprint: result.preview.fingerprint,
        idempotencyKey: randomUUID(),
        confirmation: "POST",
      });
      expect(saved.status, "the manual invoice save failed").toBe(201);
      const c = snapshotCompanyDb(target.filename);
      expect(writesBetween(b, c).contentChanged, "the manual save did not write").toBe(true);
    },
    60_000,
  );

  it("journal: the candidate is dated on the selected period and writes nothing", async () => {
    const answer = JSON.stringify({
      kind: "journal",
      memo: "演示：现金支付本月房租",
      lines: [
        { account: "5000", side: "debit", amount: "3000" },
        { account: "1000", side: "credit", amount: "3000" },
      ],
    });
    const port = mode === "demo" ? new DemoAiAdapter() : copilotPort(answer).port;
    const target = await intentFixture(port, mode, false);
    fixture = target;
    const a = snapshotCompanyDb(target.filename);
    const result = await askIntent(target, intentBody(aiIntentDemoExamples.zh[0]));
    expect(writesBetween(a, snapshotCompanyDb(target.filename))).toEqual({
      contentChanged: false,
      connectionsWithChanges: 0,
    });
    if (result.status !== "candidate" || result.kind !== "journal")
      throw new Error(JSON.stringify(result));
    expect(result.target).toEqual({ page: "journals" });
    expect(result.command).toMatchObject({
      revision: 0,
      sourceRef: `AI-${result.command.id}`,
      date: "2026-01-01",
      memo: "演示：现金支付本月房租",
      kind: "normal",
      lines: [
        { account: "5000", debit: "3000", credit: "0", dimensions: {}, suspense: null },
        { account: "1000", debit: "0", credit: "3000", dimensions: {}, suspense: null },
      ],
    });
  });
});
