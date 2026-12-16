import {
  type FinancialLeverageInput,
  financialLeverageClaimValues,
  interpretInstruction,
} from "@erp/core/application";
import {
  ma27Contrasts as cases,
  ma27Edges as edges,
  ma27FieldErrors as errors,
  ma27FinancialLeverage as ma27,
  ma27RuleBreaks as rules,
  withMa27,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { financialLeverageResult, NEVER } from "../support/demo-answer-cases-financial-leverage.ts";
import { claimExpectations } from "../support/financial-leverage-claim-patterns.ts";

// S71 `financialLeverage` (FAMA-65, D1258) AC 5, 6 and 11: only the shown raw inputs are sent, by
// both the demo and the Copilot adapter; the server recomputes the result and sends only its
// whitelist (seven keys, each plan five, the claims three), never `status` or a_p. The sample and
// cases b–g are answered in full with their own claims only. A broken whole-set rule (ri, ri+) is
// a 200 `invalid` that reaches no model. A field issue, a sent result or extra or missing keys are
// a 400, and nothing is written.
let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
let tracking: { stop(): void } | undefined;
async function stop() {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
}
afterEach(stop);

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
const body = (input: object = ma27.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "financialLeverage", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...ma27.inputs, ...change });

/** The sample's claims: both plans' leverage, and debt above the indifference point. */
const sampleClaims =
  "Claims allowed for this result: Financial leverage: plan A 1.23, plan B 1.45; total leverage: plan A 2.31, plan B 2.73. Expected EBIT 1600000.00 is above the EPS indifference point 1500000.00, so additional debt (plan B) gives the higher EPS.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "financialLeverage")} ${sampleClaims}`,
  context: {
    scope: "financialLeverage",
    teaching: true,
    language: "zh",
    input: ma27.inputs,
    result: financialLeverageResult(ma27.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"charges"', '"margin"', '"sample"'];
const planKeys = ["interest", "shares", "eps", "financialLeverage", "totalLeverage"];

/** The whole outbound context: five keys, the shown inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: FinancialLeverageInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as Record<string, unknown> & { claims: Record<string, unknown> };
  expect(keys(result)).toEqual([
    "ebit",
    "operatingLeverage",
    "indifferenceEbit",
    "indifferenceEps",
    "equityPlan",
    "debtPlan",
    "claims",
  ]);
  expect([keys(result.equityPlan), keys(result.debtPlan)]).toEqual([planKeys, planKeys]);
  expect(keys(result.claims)).toEqual(["choice", "leverageDefined", "shownTie"]);
  for (const [key, values] of Object.entries(financialLeverageClaimValues))
    expect(values).toContain(result.claims[key]);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: financialLeverage sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么选增加债务？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["1,500,000.00", "0.8250", "增加债务", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma27.inputs, serialized);
  }, 60_000);

/** The sample and cases b–g: every choice and leverageDefined value, and an EPS tie (c+). */
const answered: [string, FinancialLeverageInput][] = [
  ["sample", ma27.inputs],
  ["b", cases.indifferent.inputs],
  ["c", cases.equity.inputs],
  ["c+", cases.justAbove.inputs],
  ["c−", cases.justBelow.inputs],
  ["d", cases.debtNotApplicable.inputs],
  ["e", cases.debtAtEdge.inputs],
  ["e+", cases.debtJustApplicable.inputs],
  ["f", cases.neitherAtEdge.inputs],
  ["f+", cases.equityJustApplicable.inputs],
  ["g", cases.neither.inputs],
  ["z", edges.ebitTieEquity.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample and cases b–g and z say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(financialLeverageResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

it("financialLeverage refuses ri and ri+ with a 200 invalid, calling no model", async () => {
  const { target, adapter } = await start();
  for (const rule of rules) {
    const response = await target.send("interpret", body(rule.inputs));
    expect(response.status).toBe(200);
    expect(await response.json()).toStrictEqual({
      status: "invalid",
      issues: rule.issues.map((code) => ({ path: [], code })),
    });
  }
  expect(adapter.calls).toEqual([]);
});

/** The page's text as sent: the 20-character boundary, padded text and the widest figures. */
const boundary = "00000000003000000.00";
const spellings: [string, FinancialLeverageInput][] = [
  ["the widest operating leverage", edges.widestOperatingLeverage.inputs],
  ["the widest plan A leverage", edges.widestEquityLeverage.inputs],
  ["the widest plan B leverage", edges.widestDebtLeverage.inputs],
  ["the widest indifference point", edges.widestIndifference.inputs],
  ["the lowest EPS", edges.lowestEps.inputs],
  ["20 characters with leading zeros", withMa27({ contributionMargin: boundary })],
  ["padded with spaces", withMa27({ contributionMargin: `  ${boundary}  ` })],
  ["no places, leading zeros, -0", withMa27({ contributionMargin: "03000000", taxRate: "-0" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: financialLeverage takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(financialLeverageResult(input));
    }
  },
);

it("financialLeverage rejects a sent result, the field errors, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { newInterest: _, ...noNewInterest } = ma27.inputs;
  const result = financialLeverageResult(ma27.inputs);
  const bodies = [
    body(ma27.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ ebit: "1600000.00" }),
    withSample({ status: "calculated" }),
    body(noNewInterest),
    withSample({ contributionMargin: 3000000 }),
    withSample({ contributionMargin: `0${boundary}` }),
    ...errors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
