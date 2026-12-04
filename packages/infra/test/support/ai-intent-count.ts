import { randomUUID } from "node:crypto";
import type { AiPort } from "@erp/core/application";
import type { TradeWrite } from "@erp/core/domain";
import { intentFixture, postJson, type IntentFixture } from "./ai-intent.ts";
import { seedD865, stockProduct } from "./ai-intent-trade.ts";
import { configWindow, invoice, line } from "./trade-ledger.ts";

// AI-11 (D881) hand-computed fixture over D865's company AI: stock products P and Q, a service
// product SVC (not stock) and an inactive stock product ZOLD. On 2026-01-05 vendor S's purchase
// invoice receives P × 10 and Q × 4; nothing else moves, so the books on 2026-01-31 are 10 and 4.
export const COUNTS_ROUTE = "/api/v1/trade/inventory-counts";

const serviceProduct = {
  company: "AI",
  active: true,
  expectedRevision: 0,
  kind: "tradeProduct",
  code: "SVC",
  data: {
    ...configWindow,
    defaultDimensions: {},
    name: "Service SVC",
    type: "service",
    expenseAccount: null,
    revenueAccount: "4000",
    inventoryAccount: null,
    cogsAccount: null,
    allowedTaxCodes: ["V13"],
  },
} as TradeWrite;

/** The intent fixture over `port`, seeded with D881's masters and receipts. */
export async function countFixture(port: AiPort, provider: "copilot" | "demo") {
  const target = await intentFixture(port, provider, false);
  try {
    await seedD881(target);
  } catch (error) {
    await target.close();
    throw error;
  }
  return target;
}

/** A fake model (copilot mode) that answers each call with the next queued object. */
export const scripted = (...answers: object[]): AiPort => ({
  complete: async () => JSON.stringify(answers.shift()),
});

async function seedD881(target: IntentFixture) {
  await seedD865(target);
  const inactive = { ...stockProduct("ZOLD", "Old stock ZOLD", "V13"), active: false };
  for (const write of [stockProduct("Q", "Product Q", "V13"), serviceProduct, inactive])
    await target.trade.save(write as TradeWrite);
  const day = "2026-01-05";
  const command = invoice({
    company: "AI",
    party: "S",
    accountingDate: day,
    documentDate: day,
    taxDate: day,
    lines: [
      line({ lineId: "L1", product: "P", taxCode: "V13", quantity: "10", unitPrice: "20.00" }),
      line({ lineId: "L2", product: "Q", taxCode: "V13", quantity: "4", unitPrice: "30.00" }),
    ],
  });
  const preview = await target.tradeDocs.preview(command);
  await target.tradeDocs.confirm({
    command,
    fingerprint: preview.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
}

/** AC2: the strict submit body, completed by the test with company, a new id and an empty note. */
export const countSubmission = (draft: { countDate: string; lines: unknown[] }) => ({
  company: "AI",
  countId: randomUUID(),
  countDate: draft.countDate,
  note: "",
  lines: draft.lines,
});

type FieldError = { path: string; messageKey: string };
/** The direct submit's field errors in the intent's `{path, code}` form, with its params. */
export async function directSubmitIssues(target: IntentFixture, lines: unknown[]) {
  const response = await postJson(
    target,
    COUNTS_ROUTE,
    countSubmission({ countDate: "2026-01-31", lines }),
  );
  if (response.status !== 400) throw new Error(`submit answered ${response.status}`);
  const body = (await response.json()) as { fieldErrors: FieldError[]; params: object };
  return {
    issues: body.fieldErrors.map((error) => ({
      path: error.path.split(".").map((part) => (/^\d+$/u.test(part) ? Number(part) : part)),
      code: error.messageKey,
    })),
    params: body.params,
  };
}
