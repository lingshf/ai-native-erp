import { borrowingCostsClaimValues, interpretInstruction } from "@erp/core/application";
import {
  type BorrowingCostsSampleInputs,
  fa25Contrasts as cases,
  fa25BorrowingCosts as fa25,
  fa25FieldErrors,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { claimCases, claimExpectations } from "../support/borrowing-costs-claim-patterns.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { borrowingCostsResult, NEVER } from "../support/demo-answer-cases-borrowing-costs.ts";

// S62 `borrowingCosts` (FAMA-50, D1149 ④) AC 4 and 5: only the raw input is sent, by both the demo
// and the Copilot adapter; the server recomputes the result and sends only its whitelist, never
// `status`, the suspended months, Ic or the exact facts. The Copilot instruction lists only the
// claims this result allows. A field issue, a wrong shape, a sent result, extra keys or too many
// rows are a 400 that reaches no model, and nothing is written.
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
const body = (input: object = fa25.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "borrowingCosts", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Partial<Record<keyof BorrowingCostsSampleInputs, unknown>>) =>
  body({ ...fa25.inputs, ...change });

/** The sample's claims: suspended, eight months, idle income, four months expensed, below the cap. */
const sampleClaims =
  "Claims allowed for this result: The abnormal interruption runs more than three months in a row, so capitalisation is suspended in its months. 8 months of the year are capitalised. Idle specific funds in the capitalisation period earned 3750.00, deducted from the amount capitalised. The specific interest for the 4 months outside the capitalisation period is expensed. The amount at the capitalisation rate is below the general interest, so that amount is capitalised.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "borrowingCosts")} ${sampleClaims}`,
  context: {
    scope: "borrowingCosts",
    teaching: true,
    language: "zh",
    input: fa25.inputs,
    result: borrowingCostsResult(fa25.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
const whitelist = [
  "capitalisedMonths",
  "claims",
  "specificInterest",
  "specificCapitalised",
  "specificExpensed",
  "idleIncome",
  "generalInterest",
  "capitalisationRate",
  "weightedExcess",
  "generalCapitalised",
  "generalExpensed",
  "totalCapitalised",
  "totalExpensed",
];
/** Names that exist only on the page or inside the calculation. */
const unsent = [
  '"status"',
  "exact",
  '"periodInterest"',
  '"suspendedMonths"',
  '"idleFunds"',
  '"excessFunds"',
  '"generalAllowance"',
  '"numerator"',
];

/** The whole outbound context: five keys, the input as sent, the whitelist and six claim values. */
function expectPrivate(context: Record<string, unknown>, input: object, serialized: string[]) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  const result = context.result as { claims: Record<string, string> };
  expect(keys(result)).toEqual(whitelist);
  expect(keys(result.claims)).toEqual(keys(borrowingCostsClaimValues));
  for (const [key, value] of Object.entries(result.claims))
    expect(borrowingCostsClaimValues[key as keyof typeof borrowingCostsClaimValues]).toContain(
      value,
    );
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: borrowingCosts sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么一般借款资本化 48166.67 元？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["124416.67", "331833.33", "3750.00", "6.8000%", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), fa25.inputs, serialized);
  }, 60_000);

it.each<[string, BorrowingCostsSampleInputs]>([
  ["no interruption", cases.largest.inputs],
  ["no general rows", cases.noGeneral.inputs],
  ["three general rows", cases.largest.inputs],
  ["an interruption", cases.threeMonths.inputs],
])("borrowingCosts with %s sends the input as entered and the whitelist", async (_, input) => {
  for (const mode of ["demo", "copilot"] as const) {
    const { target, adapter } = await start(mode);
    await askInterpret(target, body(input));
    const context = sentContext(adapter.calls[0]);
    const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
    expectPrivate(context, input, [JSON.stringify(context), ...sent]);
    expect(JSON.stringify(context.result)).toBe(JSON.stringify(borrowingCostsResult(input)));
    await fixture?.close();
    tracking?.stop();
    fixture = tracking = undefined;
  }
});

it("borrowingCosts 2e, 2e′ and 2e″: the results sent differ only in claims.general", async () => {
  const { target, adapter } = await start();
  for (const { inputs } of [cases.atCap, cases.aCentMore, cases.aCentLess])
    await askInterpret(target, body(inputs));
  const [atCap, more, less] = adapter.calls.map((call) => sentContext(call).result) as {
    claims: { general: string };
  }[];
  const withoutGeneral = (result: { claims: object } | undefined) =>
    JSON.stringify({ ...result, claims: { ...result?.claims, general: null } });
  expect(withoutGeneral(more)).toBe(withoutGeneral(atCap));
  expect(withoutGeneral(less)).toBe(withoutGeneral(atCap));
  expect([atCap, more, less].map((result) => result?.claims.general)).toEqual([
    "atCap",
    "belowCap",
    "capped",
  ]);
});

/** The part of the instruction that varies with the result; the fixed part names the forbidden claims. */
const allowedPart = (instruction: string) =>
  instruction.slice(instruction.indexOf("Claims allowed for this result:"));
it.each(claimCases)(
  "borrowingCosts %s: the Copilot instruction lists only the allowed claims",
  async (_name, input, claims) => {
    const { target, adapter } = await start("copilot");
    await askInterpret(target, body(input));
    const allowed = allowedPart(adapter.sent().instruction);
    const { said, unsaid } = claimExpectations(claims);
    for (const pattern of said) expect(allowed).toMatch(pattern);
    for (const pattern of unsaid) expect(allowed).not.toMatch(pattern);
    expect(allowed).not.toMatch(NEVER);
  },
);

it("borrowingCosts rejects a sent result, field issues, a wrong shape, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { start: _, ...noStart } = fa25.inputs;
  const result = borrowingCostsResult(fa25.inputs);
  const row = { principal: "1.00", rate: "1" };
  const spend = { month: "1", amount: "1.00" };
  const bodies = [
    body(fa25.inputs, { result }),
    withSample({ result }),
    withSample({ exact: {} }),
    body(noStart),
    withSample({ start: 1 }),
    withSample({ interruption: { from: "5", to: "8" } }),
    withSample({ specific: { ...fa25.inputs.specific, extra: "1" } }),
    withSample({ general: [row, row, row, row] }),
    withSample({ expenditures: [] }),
    withSample({ expenditures: Array.from({ length: 6 }, () => spend) }),
    ...Object.values(fa25FieldErrors).map((input) => body(input)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
