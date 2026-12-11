import { type CashBudgetInput, interpretInstruction } from "@erp/core/application";
import {
  ma19CashBudget as ma19,
  ma19Contrasts,
  ma19FieldErrors,
  ma19Limits,
  withMa19,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { cashBudgetResult, NEVER } from "../support/demo-answer-cases-cash-budget.ts";

// S60 `cashBudget` (FAMA-47, D1136) AC 3: only the raw input is sent, in the wire schema's keys,
// by both the demo and the Copilot adapter; the server recomputes the budget and drops the page's
// `status` and `display`. The Copilot instruction lists only the claims this result allows. A
// field issue, a wrong shape, a sent result or any extra or missing key is a 400 that reaches no
// model, and nothing is written.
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
const body = (input: object = ma19.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "cashBudget", input, ...scope },
  teaching: true,
  language: "zh",
});
/** The sample with some fields changed. */
const withSample = (change: Partial<Record<keyof CashBudgetInput, unknown>>) =>
  body({ ...ma19.inputs, ...change });

/** The claims the sample allows: borrows in Q2, repays in Q3 and Q4, nothing owed at year end. */
const sampleClaims =
  "Claims allowed for this result: Borrows in quarters 2, each below the minimum before financing. Repays principal with its interest in quarters 3, 4. Every loan is repaid by year end.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "cashBudget")} ${sampleClaims}`,
  context: {
    scope: "cashBudget",
    teaching: true,
    language: "zh",
    input: ma19.inputs,
    result: cashBudgetResult(ma19.inputs),
  },
});
const shownResult = (call: AiCall | undefined) => {
  const sent = call?.context;
  return sent && "result" in sent ? sent.result : null;
};
const keys = (value: unknown) => Object.keys(value ?? {});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: cashBudget sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么第二季要借款？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["150000.00", "110000.00", "111600.00", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const context = adapter.calls[0]?.context;
    expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect(keys(context && "input" in context ? context.input : null)).toEqual(keys(ma19.inputs));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    for (const serialized of [context, ...sent].map((value) => JSON.stringify(value))) {
      expect(serialized).not.toContain('"status"');
      expect(serialized).not.toContain('"display"');
    }
    const result = shownResult(adapter.calls[0]);
    expect(keys(result)).toEqual([
      "quarters",
      "totals",
      "closingReceivables",
      "closingPayables",
      "outstanding",
      "endingCash",
    ]);
    expect(keys((result as { quarters: unknown[] }).quarters[0])).toEqual([
      "quarter",
      "collections",
      "payments",
      "disbursements",
      "beforeFinancing",
      "borrowed",
      "repaid",
      "interest",
      "ending",
      "repayments",
    ]);
  }, 60_000);

it("cashBudget recomputes case 9 on the server: a loan every quarter, amounts at the limit", async () => {
  const { target, adapter } = await start();
  await askInterpret(target, body(ma19Limits.largest.inputs));
  expect(JSON.stringify(shownResult(adapter.calls[0]))).toBe(
    JSON.stringify(cashBudgetResult(ma19Limits.largest.inputs)),
  );
});

// D1136 ⑤: each line is sent only when the result supports it, and no forbidden claim is sent.
const claimLines = {
  borrows: "Borrows in quarters",
  repays: "Repays principal with its interest",
  acrossLoans: "Repays from more than one loan",
  noBorrowing: "Nothing needs to be borrowed this year.",
  allRepaid: "Every loan is repaid by year end.",
  owed: "Some principal is still owed at year end",
  // AUDIT-09 (D1155): the interest wording of the repayment and year-end lines.
  repaysNoInterest:
    "Repays principal in quarters 3, 4; the interest rate is 0, so no interest is paid.",
  owedAccrued: "its accrued interest is not yet paid and is not taken from cash.",
  owedNoInterest: "the interest rate is 0, so no interest accrues on it.",
};
type ClaimLine = keyof typeof claimLines;
it.each<[string, CashBudgetInput, readonly ClaimLine[], readonly ClaimLine[]]>([
  [
    "case 1, the sample",
    ma19.inputs,
    ["borrows", "repays", "allRepaid"],
    ["acrossLoans", "noBorrowing", "owed"],
  ],
  [
    "case 3, no borrowing",
    ma19Contrasts.noBorrowing.inputs,
    ["noBorrowing"],
    ["borrows", "repays", "allRepaid"],
  ],
  [
    "case 4, owed at year end",
    ma19Contrasts.owedAtYearEnd.inputs,
    ["borrows", "owed"],
    ["acrossLoans", "allRepaid"],
  ],
  [
    "case 5, two loans",
    ma19Contrasts.twoLoans.inputs,
    ["borrows", "repays", "acrossLoans", "owed"],
    ["noBorrowing"],
  ],
  ["case 6, at the minimum", ma19Contrasts.atMinimumNoDebt.inputs, [], ["borrows", "repays"]],
  ["AUDIT-09 MA19-2 charged, the sample", ma19.inputs, ["repays"], ["repaysNoInterest"]],
  [
    "AUDIT-09 MA19-2 none, rate 0",
    withMa19({ interestRate: "0" }),
    ["repaysNoInterest"],
    ["repays"],
  ],
  [
    "AUDIT-09 MA19-5 charged, owed at year end",
    ma19Contrasts.owedAtYearEnd.inputs,
    ["owed", "owedAccrued"],
    ["owedNoInterest"],
  ],
  [
    "AUDIT-09 MA19-5 none, owed at year end at rate 0",
    { ...ma19Contrasts.owedAtYearEnd.inputs, interestRate: "0" },
    ["owed", "owedNoInterest"],
    ["owedAccrued"],
  ],
])(
  "cashBudget %s: the Copilot instruction lists only the allowed claims",
  async (_name, input, said, unsaid) => {
    const { target, adapter } = await start("copilot");
    await askInterpret(target, body(input));
    const instruction = adapter.sent().instruction;
    for (const line of said) expect(instruction).toContain(claimLines[line]);
    for (const line of unsaid) expect(instruction).not.toContain(claimLines[line]);
    expect(instruction).not.toMatch(NEVER);
  },
);

it("cashBudget rejects a sent result, field issues, a wrong shape, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { openingCash: _, ...noOpeningCash } = ma19.inputs;
  const [q1, q2, q3] = ma19.inputs.sales;
  const bodies = [
    body(ma19.inputs, { result: cashBudgetResult(ma19.inputs) }),
    withSample({ result: cashBudgetResult(ma19.inputs) }),
    withSample({ label: "2026 年预算" }),
    body(noOpeningCash),
    withSample({ sales: [q1, q2, q3] }),
    withSample({ sales: [...ma19.inputs.sales, q1] }),
    withSample({ openingCash: 50000 }),
    body(ma19FieldErrors),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

it.each([
  [
    "opening cash at the limit",
    withSample({ openingCash: "999999999.99" }),
    withSample({ openingCash: "1000000000.00" }),
  ],
  [
    "interest rate 100.00 and 100.01",
    withSample({ interestRate: "100.00" }),
    withSample({ interestRate: "100.01" }),
  ],
  [
    "borrowing unit 0.01 and 0.00",
    withSample({ borrowUnit: "0.01" }),
    withSample({ borrowUnit: "0.00" }),
  ],
])("cashBudget %s: N is accepted, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect((await target.send("interpret", at)).status).toBe(200);
  const calls = adapter.calls.length;
  expect((await target.send("interpret", past)).status).toBe(400);
  expect(adapter.calls).toHaveLength(calls);
});
