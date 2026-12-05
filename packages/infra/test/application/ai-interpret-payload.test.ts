import { afterEach, expect, it } from "vitest";
import { interpretInstruction } from "@erp/core/application";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret, interpretBody, postTwoMonths } from "../support/ai-interpret.ts";
import { httpCall, postStep } from "../support/textbook-http.ts";

// AI-04 AC1/AC2 (D832 §2.1 AI-04 and FAMA-04 rows, D836, D852): exactly this leaves for the model,
// in both modes.
let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
});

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
async function ledger(mode: keyof typeof modes) {
  const adapter = modes[mode]();
  fixture = await aiHttpFixture(adapter.port, adapter.provider);
  await postTwoMonths(fixture);
  return { target: fixture, adapter };
}

const group = (reportGroup: string, opening: number, activity: number, closing: number) => ({
  reportGroup,
  opening,
  activity,
  closing,
});
const notApplicable = { status: "notApplicable", reason: "nonPositiveDenominator" } as const;
const value = (numerator: string, denominator: string, display: string) =>
  ({ status: "value", numerator, denominator, display }) as const;
// FAMA-14 (§2.1 FAMA-14 row, D922): average assets (5,000.00 + 2,000.00) ÷ 2 = 3,500.00 = average
// equity; no liabilities, inventory or receivables; FEB has no revenue, so the margins and DuPont
// are not applicable, and turnover is 0.00 ÷ 3,500.00.
const ratios = {
  currentRatio: notApplicable,
  quickRatio: notApplicable,
  debtRatio: value("0.00", "2000.00", "0.00%"),
  grossMargin: notApplicable,
  netMargin: notApplicable,
  returnOnAssets: value("-3000.00", "3500.00", "-85.71%"),
  returnOnEquity: value("-3000.00", "3500.00", "-85.71%"),
  inventoryTurnover: notApplicable,
  receivablesTurnover: notApplicable,
  assetTurnover: value("0.00", "3500.00", "0.00"),
  equityMultiplier: value("3500.00", "3500.00", "1.00"),
  dupont: { status: "notApplicable", reason: "factorNotApplicable", factors: ["netMargin"] },
};
/** Hand-written from the §2.1 AI-04 row; minor units at scale 2. Nothing else may be sent. */
const expected = (teaching: boolean, prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(teaching),
  context: {
    scope: "statements",
    teaching,
    language: "en",
    company: { code: "AI", name: "Synthetic", currency: "CNY", scale: 2 },
    month: "2026-02",
    previousMonth: "2026-01",
    stage: "adjusted",
    groups: [
      group("capital", 0, 0, 0),
      group("cash", 500000, -300000, 200000),
      group("operatingExpense", 0, 300000, 300000),
      group("otherLiabilities", 0, 0, 0),
      group("prepayments", 0, 0, 0),
      group("retainedEarnings", 0, 0, 0),
      group("sales", 500000, 0, 500000),
    ],
    profit: { month: -300000, previousMonth: 500000 },
    ratios,
    // FAMA-04 (§2.1 FAMA-04 row): FEB pays 3,000.00 of expense from cash, a one-way outflow.
    cashFlow: {
      operating: { inflow: 0, outflow: 300000 },
      investing: { inflow: 0, outflow: 0 },
      financing: { inflow: 0, outflow: 0 },
      unclassifiedCount: 0,
      // FAMA-11 (§2.1 FAMA-11 row): the loss is all cash, so nothing adjusts it; no account codes.
      indirect: {
        basisStage: "adjusted",
        netIncome: -300000,
        nonOperatingPnl: 0,
        nonCashAdjustments: 0,
        workingCapital: [],
        operating: -300000,
        directOperating: -300000,
        difference: 0,
      },
    },
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: sends exactly the hand-written statements payload, question and teaching flag (AC1)`, async () => {
    const { target, adapter } = await ledger(mode);
    const body = interpretBody({ language: "en", teaching: true, question: "  Why a loss?\n" });
    expect(await askInterpret(target, body)).toMatchObject({ status: "answer" });
    expect(adapter.calls).toEqual([expected(true, "Why a loss?")]);
    expect(adapter.sent()).toEqual(expected(true, "Why a loss?"));
  }, 60_000);

it("asks for the principles section only in teaching mode and still answers without it (AC2)", async () => {
  const { target, adapter } = await ledger("demo");
  for (const teaching of [true, false]) {
    const result = await askInterpret(target, interpretBody({ language: "en", teaching }));
    expect(result.status).toBe("answer");
    expect(adapter.calls.at(-1)).toEqual(expected(teaching, ""));
  }
  const [on, off] = adapter.calls.map((call) =>
    call.mode === "interpret" ? call.instruction : "",
  );
  expect(on).toContain("Accounting principles");
  expect(off).not.toContain("Accounting principles");
  expect(off).not.toContain("会计原理");
}, 60_000);

it("sends null for the previous month when the ledger has no period before", async () => {
  const { target, adapter } = await ledger("demo");
  await askInterpret(
    target,
    interpretBody({ month: "2026-01", scope: { kind: "statements", stage: "postClosing" } }),
  );
  const call = adapter.calls[0];
  expect(call?.mode === "interpret" && call.context).toMatchObject({
    month: "2026-01",
    previousMonth: null,
    stage: "postClosing",
    profit: { month: 500000, previousMonth: null },
    cashFlow: {
      operating: { inflow: 500000, outflow: 0 },
      unclassifiedCount: 0,
      indirect: { basisStage: "adjusted", operating: 500000, difference: 0 },
    },
  });
}, 60_000);

// FAMA-11 (D902) AC5: 60 operating balance sheet accounts in 6 report groups leave as 6 working
// capital rows, never as account codes.
const workingCapitalGroups = [
  ["receivables", "ASSET"],
  ["inventory", "ASSET"],
  ["prepayments", "ASSET"],
  ["otherAssets", "ASSET"],
  ["payables", "LIABILITY"],
  ["taxLiabilities", "LIABILITY"],
] as const;
const sixtyCodes = workingCapitalGroups.flatMap((_, group) =>
  Array.from({ length: 10 }, (_, n) => `9${group + 1}0${n}`),
);

it("sends one working capital row per report group for 60 accounts, with no account code (AC5)", async () => {
  const { target, adapter } = await ledger("demo");
  const call = httpCall(target.base);
  for (const [index, code] of sixtyCodes.entries()) {
    const [reportGroup, category] = workingCapitalGroups[Math.floor(index / 10)] ?? [];
    await call("POST", "/api/v1/accounts", {
      ...{
        company: "AI",
        revision: 0,
        code,
        name: `Working capital ${code}`,
        category,
        reportGroup,
      },
      ...{ normalSide: category === "ASSET" ? "DEBIT" : "CREDIT", purpose: "general" },
      ...{ controlModule: null, contraOf: null, manualAllowed: true, active: true },
    });
  }
  const lines = sixtyCodes.map((code, index) =>
    index < 40
      ? { account: code, debit: "1.00", credit: "0" }
      : { account: code, debit: "0", credit: "1.00" },
  );
  lines.push({ account: "4000", debit: "0", credit: "20.00" });
  const description = "Sixty accounts";
  await postStep(call, "AI", { id: "WC", date: "2026-02-20", description, kind: "normal", lines });
  await askInterpret(target, interpretBody());
  const call0 = adapter.calls.at(-1);
  const context = call0?.mode === "interpret" ? call0.context : undefined;
  expect(context?.cashFlow?.indirect?.workingCapital).toEqual(
    workingCapitalGroups.map(([reportGroup, category]) => ({
      reportGroup,
      change: category === "ASSET" ? -1000 : 1000,
    })),
  );
  const sent = JSON.stringify(context);
  for (const code of sixtyCodes) expect(sent).not.toContain(code);
}, 60_000);
