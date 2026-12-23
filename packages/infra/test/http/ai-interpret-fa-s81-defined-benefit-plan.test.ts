import {
  type DefinedBenefitPlanInput,
  definedBenefitPlanClaimValues,
  interpretInstruction,
} from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import {
  fa41Contrasts as cases,
  fa41FieldErrors as errors,
  fa41DefinedBenefitPlan as fa41,
  fa41RuleBreaks as ruleBreaks,
  withFa41,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { claimExpectations } from "../support/defined-benefit-plan-claim-patterns.ts";
import {
  definedBenefitPlanResult,
  NEVER,
} from "../support/demo-answer-cases-defined-benefit-plan.ts";

// S81 `definedBenefitPlan` (FAMA-84, D1326) AC 5: only the eight raw inputs are sent, by both the
// demo and the Copilot adapter; the server recomputes the result and sends only its whitelist
// (eleven amounts and the one claim), never `status`. The sample, a–c, d′, e′, e2′, f and h are
// answered with their own claim only. The whole-set rules d, e, e2 and g are a 200 with `invalid`
// reaching no model; a field issue (n1–n4), a sent result or extra or missing keys are a 400
// reaching no model. Nothing is written.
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
const body = (input: object = fa41.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "definedBenefitPlan", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...fa41.inputs, ...change });

/** The sample's claim: a loss in OCI from an actuarial loss and a return below interest income. */
const sampleClaims =
  "Claims allowed for this result: Remeasurements are a loss of 50.00, in other comprehensive income and never reclassified: an actuarial loss of 40.00 on the obligation; plan assets returned 10.00 less than interest income.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "definedBenefitPlan")} ${sampleClaims}`,
  context: {
    scope: "definedBenefitPlan",
    teaching: true,
    language: "zh",
    input: fa41.inputs,
    result: definedBenefitPlanResult(fa41.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"', '"units"', '"cents"'];
const inputKeys = [
  "openingObligation",
  "openingAssets",
  "discountRate",
  "currentServiceCost",
  "contributions",
  "benefitsPaid",
  "closingObligation",
  "closingAssets",
];
const whitelist = [
  "interestCost",
  "interestIncome",
  "netInterest",
  "profitOrLoss",
  "expectedObligation",
  "actuarialLoss",
  "expectedAssets",
  "returnExcludingInterest",
  "otherComprehensiveIncome",
  "openingNetLiability",
  "closingNetLiability",
  "claims",
];

/** The whole outbound context: five keys, the eight inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: DefinedBenefitPlanInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(inputKeys);
  const result = context.result as Record<string, unknown> & { claims: Record<string, unknown> };
  expect(keys(result)).toEqual(whitelist);
  expect(keys(result.claims)).toEqual(["remeasurement"]);
  expect(definedBenefitPlanClaimValues.remeasurement).toContain(result.claims.remeasurement);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

it("definedBenefitPlan is the 103rd interpret scope, right after portfolioRisk", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(110);
  expect(kinds[102]).toBe("definedBenefitPlan");
  expect(kinds[101]).toBe("portfolioRisk");
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: definedBenefitPlan sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么其他综合收益是损失 50.00？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["130.00", "10.00", "50.00", "40.00", "280.00", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), fa41.inputs, serialized);
  }, 60_000);

/** The sample, a–c, d′, e′, e2′, f and h: all three claim values and the rules' edges. */
const answered: [string, DefinedBenefitPlanInput][] = [
  ["sample", fa41.inputs],
  ["a", cases.gain.inputs],
  ["b", cases.none.inputs],
  ["c", cases.actuarialGain.inputs],
  ["d′", cases.fullyFunded.inputs],
  ["e′", cases.assetsUsedUp.inputs],
  ["e2′", cases.obligationUsedUp.inputs],
  ["f", cases.zeroRate.inputs],
  ["h", cases.halfUp.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample, a–c, d′, e′, e2′, f and h say only their own claim",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(definedBenefitPlanResult(input));
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

/** The page's text as sent: the 20-character boundary, padded text and normalised spellings. */
const boundary = "00000000000001150.00";
const spellings: [string, DefinedBenefitPlanInput][] = [
  ["20 characters with leading zeros", withFa41({ closingObligation: boundary })],
  ["padded with spaces", withFa41({ closingObligation: `  ${boundary}  ` })],
  ["leading zeros and one place", withFa41({ closingAssets: "0870", discountRate: "5.0" })],
  ["whole amounts", withFa41({ openingObligation: "1000", benefitsPaid: "60" })],
  ["benefits that exactly use up the assets", cases.assetsUsedUp.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: definedBenefitPlan takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(definedBenefitPlanResult(input));
    }
  },
);

it.each(["demo", "copilot"] as const)(
  "%s: d, e, e2 and g break a whole-set rule: 200 with invalid, no model asked",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const { inputs, issues } of ruleBreaks)
      expect(await askInterpret(target, body(inputs))).toEqual({
        status: "invalid",
        issues: issues.map((code) => ({ path: [], code })),
      });
    expect(adapter.calls).toEqual([]);
  },
);

it("definedBenefitPlan rejects a sent result, n1–n4, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { closingAssets: _, ...noClosingAssets } = fa41.inputs;
  const result = definedBenefitPlanResult(fa41.inputs);
  const bodies = [
    body(fa41.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ profitOrLoss: "130.00" }),
    withSample({ status: "calculated" }),
    body(noClosingAssets),
    withSample({ closingAssets: null }),
    withSample({ closingAssets: 870 }),
    withSample({ closingObligation: `0${boundary}` }),
    ...errors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
