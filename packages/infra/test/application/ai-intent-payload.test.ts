import { afterEach, expect, it } from "vitest";
import { DimensionService } from "@erp/core/application";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { seedTradeMasters } from "../support/trade-ledger.ts";
import {
  askIntent,
  copilotPort,
  intentBody,
  intentFixture,
  recordingPort,
  type AiCall,
  type IntentFixture,
} from "../support/ai-intent.ts";

// AI-02 AC5/AC6 (D832 §2.1 AI-02 row, D851): exactly this leaves for the model, in both modes.
let fixture: IntentFixture | undefined;
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
});

const answer = JSON.stringify({
  kind: "invoice",
  side: "AP",
  party: "ACME",
  lines: [{ product: "RENT", quantity: "10", unitPrice: "20" }],
});
/** One adapter per mode; `calls()` counts every adapter call, `sent()` is what the model got. */
const modes = {
  demo() {
    const recorded = recordingPort(new DemoAiAdapter());
    return { ...recorded, provider: "demo" as const, sent: () => recorded.calls.at(-1) };
  },
  copilot() {
    const copilot = copilotPort(answer);
    const recorded = recordingPort(copilot.port);
    return { ...recorded, provider: "copilot" as const, sent: copilot.payload };
  },
};
const prompt = "向 Acme Supply 赊购 10 件，单价 20";

async function seeded(mode: keyof typeof modes) {
  const adapter = modes[mode]();
  const target = await intentFixture(adapter.port, adapter.provider);
  fixture = target;
  const vendor = { role: "vendor", apProfile: "PAY", arProfile: null, terms: "N30" };
  await target.save("AI", "tradeParty", "ACME", {
    ...vendor,
    name: "Acme Supply",
    role: "both",
    arProfile: "REC",
    allowedTaxCodes: ["VAT", "EXEMPT"],
  });
  await target.save("AI", "tradeParty", "ZOLD", { ...vendor, allowedTaxCodes: ["VAT"] });
  const expense = { type: "expense", expenseAccount: "5000", revenueAccount: null };
  await target.save("AI", "tradeProduct", "ZOLDP", { ...expense, allowedTaxCodes: ["VAT"] });
  await target.master.createCompany({
    code: "AI2",
    name: "Other",
    currency: "CNY",
    scale: 2,
    year: 2026,
    closeMode: "annual",
  });
  await seedTradeMasters(target.master, target.trade, "AI2", 1);
  await target.save("AI2", "tradeParty", "OTHER", {
    ...vendor,
    name: "Acme Supply",
    allowedTaxCodes: ["VAT"],
  });
  await target.save("AI2", "tradeProduct", "OTHERP", { ...expense, allowedTaxCodes: ["VAT"] });
  const dimensions = new DimensionService(target.store);
  const common = { revision: 0, active: true, from: "2026-01-01", to: "2026-12-31" };
  await dimensions.save("AI", { ...common, kind: "dimension", code: "DEPT", name: "Department" });
  const value = { ...common, kind: "value" as const, dimension: "DEPT" };
  await dimensions.save("AI", { ...value, code: "OPS", name: "Operations" });
  await dimensions.save("AI", { ...value, code: "OLD", name: "Retired", active: false });
  return { target, adapter };
}

const account = (code: string, name: string, reportGroup: string, normalSide: string) => ({
  code,
  name,
  reportGroup,
  normalSide,
});
const fictional = { name: "Fictional" };
/** Hand-written from the §2.1 AI-02 row; nothing else may be in the payload. */
const expected: AiCall = {
  mode: "intent",
  prompt,
  context: {
    company: { code: "AI", name: "Synthetic", currency: "CNY", scale: 2 },
    period: { month: "2026-01", date: "2026-01-01" },
    parties: [
      { code: "ACME", name: "Acme Supply", sides: ["AP", "AR"] },
      { code: "C1", ...fictional, sides: ["AR"] },
      { code: "V1", ...fictional, sides: ["AP"] },
      { code: "V2", ...fictional, sides: ["AP"] },
    ],
    products: [
      { code: "CONSULT", ...fictional, type: "service", sides: ["AR"], taxCode: "VAT" },
      { code: "RENT", ...fictional, type: "expense", sides: ["AP"], taxCode: "EXEMPT" },
      { code: "WAGE", ...fictional, type: "expense", sides: ["AP"], taxCode: "VAT" },
    ],
    taxCodes: [
      { code: "EXEMPT", ratePercent: "0" },
      { code: "VAT", ratePercent: "13" },
    ],
    currencies: ["CNY"],
    accounts: [
      account("1000", "现金 / Cash", "cash", "DEBIT"),
      account("1200", "预付费用 / Prepayments", "prepayments", "DEBIT"),
      account("2000", "应计负债 / Accrued liabilities", "otherLiabilities", "CREDIT"),
      account("3000", "投入资本 / Contributed capital", "capital", "CREDIT"),
      account("3100", "留存收益 / Retained earnings", "retainedEarnings", "CREDIT"),
      account("4000", "服务收入 / Service revenue", "sales", "CREDIT"),
      account("5000", "租金费用 / Rent expense", "operatingExpense", "DEBIT"),
      account("5100", "工资费用 / Wages expense", "operatingExpense", "DEBIT"),
    ],
    dimensions: [{ dimension: "DEPT", code: "OPS", name: "Operations" }],
  } as unknown as AiCall["context"],
};

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: sends exactly the hand-written AI-02 payload — one company, eligible sides, named first (AC5)`, async () => {
    const { target, adapter } = await seeded(mode);
    const result = await askIntent(target, intentBody(`  ${prompt}\n`));
    expect(result).toMatchObject({
      status: "candidate",
      kind: "invoice",
      command: { party: "ACME" },
    });
    expect(adapter.calls).toHaveLength(1);
    expect(adapter.calls[0]).toEqual(expected);
    expect(adapter.sent()).toEqual(expected);
  }, 60_000);

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: refuses a context over 64 KB as scope_too_large without calling the adapter (AC6)`, async () => {
    const { target, adapter } = await seeded(mode);
    for (let index = 0; index < 250; index++)
      await target.master.saveAccount(
        "AI",
        {
          code: String(6000 + index),
          name: `${"长".repeat(70)}${String(index).padStart(10, "0")}`,
          category: "EXPENSE",
          reportGroup: "operatingExpense",
          controlModule: null,
          purpose: "general",
          normalSide: "DEBIT",
          contraOf: null,
          active: true,
          manualAllowed: true,
        },
        0,
      );
    expect(await askIntent(target, intentBody(prompt))).toEqual({
      status: "invalid",
      kind: null,
      issues: [{ path: [], code: "scope_too_large" }],
    });
    expect(adapter.calls).toHaveLength(0);
    expect(adapter.sent()).toBeFalsy();
  }, 60_000);
