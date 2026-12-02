// FAMA-08 (D861) AC6: the `budget` interpret scope sends exactly the AI epic §2.1 "FAMA-08 budget"
// row from saved budgets, is bounded at 200 rows before any call, and writes nothing.
import { interpretInstruction } from "@erp/core/application";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret, step } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { httpCall, postStep } from "../support/textbook-http.ts";

let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
let tracking: { stop(): void } | undefined;
afterEach(async () => {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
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
/** January: 5,000 cash revenue and 3,000 rent, against a saved budget of 6,000, 3,000 and wages 0. */
async function start(mode: keyof typeof modes) {
  tracking = trackSqliteConnections();
  const adapter = modes[mode]();
  fixture = await aiHttpFixture(adapter.port, adapter.provider);
  const call = httpCall(fixture.base);
  await postStep(call, "AI", step("REV", "2026-01-15", "1000", "4000", "5000.00"));
  await postStep(call, "AI", step("RENT", "2026-01-20", "5000", "1000", "3000.00"));
  const save = (revision: number, rows: object[]) =>
    call("PUT", "/api/v1/ma/budgets", { company: "AI", month: "2026-01", revision, rows });
  await save(0, [
    { account: "4000", amount: "6000" },
    { account: "5000", amount: "3000" },
    { account: "5100", amount: "0" },
  ]);
  return { target: fixture, adapter, call, save };
}
const body = (overrides: object = {}) => ({
  company: "AI",
  month: "2026-01",
  scope: { kind: "budget" },
  teaching: true,
  language: "zh",
  ...overrides,
});

/** Hand-written from the §2.1 row: per account code, name, budget, actual, variance, rate, verdict. */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "budget"),
  context: {
    scope: "budget",
    teaching: true,
    language: "zh",
    rows: [
      {
        code: "4000",
        name: "服务收入 / Service revenue",
        budget: "6000.00",
        actual: "5000.00",
        variance: "-1000.00",
        rate: "-16.67",
        verdict: "unfavourable",
      },
      {
        code: "5000",
        name: "租金费用 / Rent expense",
        budget: "3000.00",
        actual: "3000.00",
        variance: "0.00",
        rate: "0.00",
        verdict: "even",
      },
      {
        code: "5100",
        name: "工资费用 / Wages expense",
        budget: "0.00",
        actual: "0.00",
        variance: "0.00",
        rate: null,
        verdict: "even",
      },
    ],
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: sends exactly the saved budget against actual, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, body({ question: " 哪项差异最大？ " }));
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        expect(result.text).toContain("管理会计原理");
      }
    });
    expect(adapter.calls).toEqual([expected("哪项差异最大？")]);
    expect(adapter.sent()).toEqual(expected("哪项差异最大？"));
  }, 60_000);

it("answers in English without the teaching section", async () => {
  const { target } = await start("demo");
  const result = await askInterpret(target, body({ teaching: false, language: "en" }));
  expect(result.status === "answer" && result.text).toMatch(/^Demo interpretation/u);
  expect(result.status === "answer" && result.text).not.toContain("principles");
});

it("returns invalid for more than 200 rows without calling AI", async () => {
  const { target, adapter, save } = await start("demo");
  const codes = Array.from({ length: 199 }, (_, index) => `6${String(index).padStart(3, "0")}`);
  for (const code of codes)
    await target.master.saveAccount(
      "AI",
      {
        code,
        name: `Synthetic ${code}`,
        category: "EXPENSE",
        reportGroup: "operatingExpense",
        normalSide: "DEBIT",
        purpose: "general",
        controlModule: null,
        contraOf: null,
        manualAllowed: true,
        active: true,
      },
      0,
    );
  const rows = codes.map((account) => ({ account, amount: "1" }));
  await save(1, [{ account: "4000", amount: "6000" }, ...rows]);
  expect(await askInterpret(target, body())).toEqual({
    status: "invalid",
    issues: [{ path: [], code: "scope_too_large" }],
  });
  expect(adapter.calls).toEqual([]);
}, 60_000);
