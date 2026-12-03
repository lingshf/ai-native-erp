import { interpretInstruction } from "@erp/core/application";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { seedHandFixture, tradeBody } from "../support/ai-interpret-trade.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// AI-06 (AI epic §2.1 AI-06 rows, D864) ACs 1, 2, 4, 5 on the task book's hand fixture: exactly the
// listed keys leave, the numbers are the hand-calculated ones, the demo computes from them, and
// interpreting writes nothing (aiHttpFixture: all-table hash + total_changes()).
let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
let tracking: { stop(): void } | undefined;
afterEach(async () => {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
});

async function start(provider: "demo" | "copilot") {
  tracking = trackSqliteConnections();
  const copilot = copilotPort("Synthetic interpretation.");
  const recorded = recordingPort(provider === "demo" ? new DemoAiAdapter() : copilot.port);
  fixture = await aiHttpFixture(recorded.port, provider);
  return { target: fixture, recorded, copilot, ...(await seedHandFixture(fixture)) };
}

const header = (scope: string) => ({ scope, teaching: false, language: "zh", month: "2026-02" });
const zero = "0.00";
const ageing = {
  ...header("ageing"),
  ageingDate: "2026-02-28",
  side: null,
  currencies: [
    {
      currency: "CNY",
      invoiceGross: "3390.00",
      notDue: "2260.00",
      overdue1_30: zero,
      overdue31_60: "1130.00",
      overdue61_90: zero,
      overdue91Plus: zero,
      creditGross: zero,
      advanceGross: zero,
      accGross: "3390.00",
    },
  ],
  overdue: [
    {
      currency: "CNY",
      remaining: "1130.00",
      dueDate: "2026-01-10",
      overdueDays: 49,
      bucket: "overdue31_60",
    },
  ],
};
const balanced = (code: string, name: string, amount: string) => ({
  code,
  name,
  currency: "CNY",
  subledger: amount,
  tradeGl: amount,
  openingGl: zero,
  otherSource: zero,
  gl: amount,
  tradeDifference: zero,
  difference: zero,
});
const reconciliation = {
  ...header("reconciliation"),
  cutoff: "2026-02-28",
  accounts: [
    balanced("1250", "Control 1250", zero),
    balanced("1300", "Control 1300", "3390.00"),
    balanced("2100", "Control 2100", zero),
    balanced("2300", "Control 2300", zero),
  ],
};
const tradeItem = {
  ...header("tradeItem"),
  item: {
    kind: "invoice",
    side: "AR",
    currency: "CNY",
    documentDate: "2026-01-05",
    dueDate: "2026-01-10",
    discountDate: "2026-01-07",
    original: { gross: "1130.00", net: "1000.00", tax: "130.00" },
    remaining: { gross: "1130.00", net: "1000.00", tax: "130.00" },
    bucket: "overdue31_60",
    overdueDays: 49,
    settlementCount: 0,
    settledGross: zero,
    lines: { count: 1, taxCodes: ["VAT"] },
  },
};
const sent = (kind: string, context: object): AiCall => ({
  mode: "interpret",
  prompt: "",
  instruction: interpretInstruction(false, kind),
  context,
});

it("sends exactly the §2.1 keys with the hand-calculated numbers, without writing", async () => {
  const { target, recorded, copilot, x } = await start("copilot");
  const cases = [
    [{ kind: "ageing" }, ageing],
    [{ kind: "reconciliation" }, reconciliation],
    [{ kind: "tradeItem", itemId: x }, tradeItem],
  ] as const;
  for (const [scope, context] of cases) {
    await expectNoWritesTo(target.filename, async () => {
      expect(await askInterpret(target, tradeBody(scope))).toMatchObject({ status: "answer" });
    });
    expect(recorded.calls.at(-1)).toEqual(sent(scope.kind, context));
    expect(copilot.payload()).toEqual(sent(scope.kind, context));
  }
}, 60_000);

it("sends only the chosen side's ageing", async () => {
  const { target, recorded } = await start("copilot");
  await askInterpret(target, tradeBody({ kind: "ageing", side: "AP" }));
  const empty = Object.fromEntries(Object.keys(ageing.currencies[0]).map((key) => [key, zero]));
  expect(recorded.calls[0]?.context).toMatchObject({
    side: "AP",
    currencies: [{ ...empty, currency: "CNY" }],
    overdue: [],
  });
}, 60_000);

const demoCases = {
  zh: {
    ageing: ["1,130.00", "33.33%", "31–60 天"],
    reconciliation: ["差异为 0"],
    tradeItem: ["逾期 49 天"],
  },
  en: {
    ageing: ["1,130.00", "33.33%", "31–60 days"],
    reconciliation: ["the difference is 0"],
    tradeItem: ["49 days overdue"],
  },
} as const;

for (const language of ["zh", "en"] as const)
  it(`demo (${language}) answers with numbers computed from the context`, async () => {
    const { target, x } = await start("demo");
    const scopes = {
      ageing: { kind: "ageing" },
      reconciliation: { kind: "reconciliation" },
      tradeItem: { kind: "tradeItem", itemId: x },
    };
    for (const [kind, expected] of Object.entries(demoCases[language])) {
      const scope = scopes[kind as keyof typeof scopes];
      const result = await askInterpret(target, tradeBody(scope, { language, teaching: true }));
      if (result.status !== "answer") throw new Error(`${kind} was not answered`);
      for (const text of expected) expect(result.text).toContain(text);
      expect(result.text).toContain(language === "zh" ? "会计原理" : "Accounting principles");
    }
  }, 60_000);
