import { interpretInstruction } from "@erp/core/application";
import {
  type ExpectedCreditLossExpectation,
  type ExpectedCreditLossRowExpectation,
  fa18Contrasts,
  fa18ExpectedCreditLoss as fa18,
  fa18Limits,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S53 `expectedCreditLoss` (FAMA-36, D1070) AC 4 and 6: only the inputs are sent; the server
// recomputes rows 1, 2 and m of the assessments and three totals. A field's N+1, 60 assessments,
// a loss above the carrying amount, a sent result or any extra or missing key is a 400 that reaches
// no model, and nothing is written.
let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
let tracking: { stop(): void } | undefined;
afterEach(async () => {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
});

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
async function start(mode: keyof typeof modes = "demo") {
  tracking = trackSqliteConnections();
  const adapter = modes[mode]();
  fixture = await aiHttpFixture(adapter.port, adapter.provider);
  return { target: fixture, adapter };
}
const body = (inputs: object = fa18.inputs, overrides: object = {}, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "expectedCreditLoss", inputs, ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});
const withField = (change: object) => body({ ...fa18.inputs, ...change });
const assessments = (count: number, expectedLoss = "0.00") =>
  Array.from({ length: count }, () => ({ stage: "1", expectedLoss }));

/** A hand-calculated row narrowed to the excerpt's eight keys, in their order. */
const excerptRow = (row: ExpectedCreditLossRowExpectation) => ({
  period: row.period,
  stage: row.stage,
  interestBasis: row.interestBasis,
  interestBasisAmount: row.interestBasisAmount,
  interestIncome: row.interestIncome,
  allowanceUnwinding: row.allowanceUnwinding,
  expectedLoss: row.expectedLoss,
  impairment: row.impairment,
});
/** The hand-calculated result as the context sends it: rows 1, 2 and m and three totals. */
function contextResult(expected: ExpectedCreditLossExpectation) {
  const { rows, assessmentRows, totalInterestIncome, totalImpairment } = expected;
  const excerpt = rows.length <= 3 ? rows : [rows[0], rows[1], rows.at(-1)];
  return {
    status: "ok",
    assessmentRows,
    excerpt: excerpt.flatMap((row) => (row ? [excerptRow(row)] : [])),
    totalInterestIncome,
    totalImpairment,
    closingLossAllowance: expected.closingLossAllowance,
  };
}

const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "expectedCreditLoss"),
  context: {
    scope: "expectedCreditLoss",
    teaching: true,
    language: "zh",
    inputs: fa18.inputs,
    result: contextResult(fa18.expected),
  },
});
const shownResult = (call: AiCall | undefined) => {
  const sent = call?.context;
  return sent && "result" in sent ? sent.result : null;
};

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: expectedCreditLoss sends the inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, body(undefined, { question: "准备怎么变的？" }));
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["935548.91", "19990.65 + 10009.35", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected("准备怎么变的？")]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected("准备怎么变的？"));
    expect(Object.keys(adapter.calls[0]?.context ?? {}).sort()).toEqual(
      ["inputs", "language", "result", "scope", "teaching"].sort(),
    );
    expect(JSON.stringify(shownResult(adapter.calls[0]))).toBe(
      JSON.stringify(contextResult(fa18.expected)),
    );
  }, 60_000);

it("expectedCreditLoss case 3 sends one row; case 6 sends status and reason only", async () => {
  const { target, adapter } = await start();
  await askInterpret(target, body(fa18Contrasts.oneStageThree.inputs));
  expect(JSON.stringify(shownResult(adapter.calls[0]))).toBe(
    JSON.stringify(contextResult(fa18Contrasts.oneStageThree.expected)),
  );
  expect(shownResult(adapter.calls[0])).toMatchObject({ assessmentRows: 1, excerpt: [{}] });
  expect((await target.send("interpret", body(fa18Limits.noRate.inputs))).status).toBe(200);
  expect(shownResult(adapter.calls[1])).toStrictEqual(fa18Limits.noRate.expected);
});

it("expectedCreditLoss at every limit sends rows 1, 2 and 59 of 59", async () => {
  const { target, adapter } = await start();
  await askInterpret(target, body(fa18Limits.widest.inputs));
  const { firstRow, laterRow } = fa18Limits.widest.expected;
  expect(shownResult(adapter.calls[0])).toStrictEqual({
    status: "ok",
    assessmentRows: 59,
    excerpt: [excerptRow(firstRow), excerptRow(laterRow(2)), excerptRow(laterRow(59))],
    totalInterestIncome: fa18Limits.widest.expected.totalInterestIncome,
    totalImpairment: fa18Limits.widest.expected.totalImpairment,
    closingLossAllowance: fa18Limits.widest.expected.closingLossAllowance,
  });
});

it("expectedCreditLoss rejects a sent result, 60 assessments, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { assessments: _assessments, ...noAssessments } = fa18.inputs;
  const { price: _price, ...noPrice } = fa18.inputs;
  const bodies = [
    body(fa18.inputs, {}, { result: contextResult(fa18.expected) }),
    withField({ result: contextResult(fa18.expected) }),
    withField({ note: "x" }),
    withField({
      assessments: [{ stage: "1", expectedLoss: "0.00", note: "x" }, ...assessments(3)],
    }),
    withField({ assessments: assessments(60) }),
    body(fa18Limits.aboveCarrying.inputs),
    body(fa18Limits.onePeriod),
    body(noAssessments),
    body(noPrice),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

const long = { periods: "60" };
it.each([
  ["assessment count 1 and 0", { assessments: assessments(1) }, { assessments: [] }],
  [
    "assessment count n − 1 and n",
    { assessments: assessments(4) },
    { assessments: assessments(5) },
  ],
  [
    "assessment count 59 and 60",
    { ...long, assessments: assessments(59) },
    { ...long, assessments: assessments(60) },
  ],
  [
    "stage 1 and 0",
    { assessments: [{ stage: "1", expectedLoss: "0.00" }] },
    { assessments: [{ stage: "0", expectedLoss: "0.00" }] },
  ],
  [
    "stage 3 and 4",
    { assessments: [{ stage: "3", expectedLoss: "0.00" }] },
    { assessments: [{ stage: "4", expectedLoss: "0.00" }] },
  ],
  [
    "stage 3 and 1.5",
    { assessments: [{ stage: "3", expectedLoss: "0.00" }] },
    { assessments: [{ stage: "1.5", expectedLoss: "0.00" }] },
  ],
  ["loss ≥ 0", { assessments: assessments(1, "0.00") }, { assessments: assessments(1, "-0.01") }],
  [
    "loss places",
    { assessments: assessments(1, "1.25") },
    { assessments: assessments(1, "1.255") },
  ],
  [
    "loss at the carrying amount",
    { assessments: assessments(1, fa18Limits.aboveCarrying.limit) },
    fa18Limits.aboveCarrying.inputs,
  ],
])("expectedCreditLoss %s: N is accepted, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect((await target.send("interpret", withField(at))).status).toBe(200);
  const calls = adapter.calls.length;
  expect((await target.send("interpret", withField(past))).status).toBe(400);
  expect(adapter.calls).toHaveLength(calls);
});
