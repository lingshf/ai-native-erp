import {
  type EquityMethodTransitionInput,
  equityMethodTransitionClaimValues,
  interpretInstruction,
} from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import {
  fa42Contrasts as cases,
  fa42FieldErrors as errors,
  fa42EquityMethodTransition as fa42,
  fa42RuleBreaks as ruleBreaks,
  withFa42,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import {
  equityMethodTransitionResult,
  NEVER,
} from "../support/demo-answer-cases-equity-method-transition.ts";
import { claimExpectations } from "../support/equity-method-transition-claim-patterns.ts";

// S82 `equityMethodTransition` (FAMA-86, D1331) AC 5: only the ten raw inputs are sent, by both
// the demo and the Copilot adapter; the server recomputes the result and sends only its whitelist
// (fifteen figures and the two claims), never `status`. The sample, a–k, k2, r1′, r2′ and r4′ are
// answered with their own claims only. The whole-set rules r1–r4 are a 200 with `invalid` reaching
// no model; a field issue (n1–n4, n6), a sent result or extra or missing keys are a 400 reaching
// no model; n5 (a "-0" profit) is answered. Nothing is written.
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
const body = (input: object = fa42.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "equityMethodTransition", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...fa42.inputs, ...change });

/** The sample's claims: 400,000.00 goodwill with no adjustment, and a 600,000.00 gain. */
const sampleClaims =
  "Claims allowed for this result: Remaining cost 4000000.00 is above its 3600000.00 share of fair net assets: 400000.00 goodwill, no adjustment. Proceeds 2600000.00 exceed the 2000000.00 carrying amount sold: a 600000.00 gain; investment income 800000.00.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "equityMethodTransition")} ${sampleClaims}`,
  context: {
    scope: "equityMethodTransition",
    teaching: true,
    language: "zh",
    input: fa42.inputs,
    result: equityMethodTransitionResult(fa42.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"', '"units"', '"cents"', '"figures"'];
const inputKeys = (
  "originalCost originalPercent acquisitionFairNetAssets disposedPercent disposalProceeds " +
  "priorProfit priorDividends currentProfit ociChange reserveRate"
).split(" ");
const whitelist = (
  "remainingPercent disposedCarryingAmount disposalGain remainingCost retainedFairShare " +
  "costLessShare costAdjustment priorShare currentShare ociShare adjustedCarryingAmount " +
  "retainedEarningsAdjustment surplusReserve undistributedProfit investmentIncome claims"
).split(" ");

/** The whole outbound context: five keys, the ten inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: EquityMethodTransitionInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(inputKeys);
  const result = context.result as Record<string, unknown> & { claims: Record<string, unknown> };
  expect(keys(result)).toEqual(whitelist);
  expect(keys(result.claims)).toEqual(["initialDifference", "disposal"]);
  const values = equityMethodTransitionClaimValues;
  expect(values.initialDifference).toContain(result.claims.initialDifference);
  expect(values.disposal).toContain(result.claims.disposal);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

it("equityMethodTransition is the 105th interpret scope, right after convertibleBond", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(116);
  expect(kinds[104]).toBe("equityMethodTransition");
  expect(kinds[103]).toBe("convertibleBond");
});

const sampleQuoted = ["480,000.00", "200,000.00", "80,000.00", "4,760,000.00", "400,000.00"];
for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: equityMethodTransition sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么账面价值是 4,760,000.00？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of [...sampleQuoted, "600,000.00", "800,000.00", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), fa42.inputs, serialized);
  }, 60_000);

/** The sample, a–k, k2, r1′, r2′ and r4′: all nine claim combinations and the rules' edges. */
const answered: [string, EquityMethodTransitionInput][] = [
  ["sample", fa42.inputs],
  ["a", cases.noDifference.inputs],
  ["b", cases.bargain.inputs],
  ["c", cases.noDisposalGain.inputs],
  ["d", cases.disposalLoss.inputs],
  ["e", cases.noDifferenceNoGain.inputs],
  ["f", cases.noDifferenceLoss.inputs],
  ["g", cases.bargainNoGain.inputs],
  ["h", cases.bargainLoss.inputs],
  ["i", cases.investeeLosses.inputs],
  ["j", cases.noReserve.inputs],
  ["k", cases.halfCentUp.inputs],
  ["k2", cases.negativeHalfCent.inputs],
  ["r1′", cases.influenceEdge.inputs],
  ["r2′", cases.controlEdge.inputs],
  ["r4′", cases.zeroCarryingAmount.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample, a–k, k2, r1′, r2′ and r4′ say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(equityMethodTransitionResult(input));
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

/** The page's text as sent: the 20-character boundary, padded text, spellings and n5's "-0". */
const boundary = "00000000002600000.00";
const spellings: [string, EquityMethodTransitionInput][] = [
  ["20 characters with leading zeros", withFa42({ disposalProceeds: boundary })],
  ["padded with spaces", withFa42({ disposalProceeds: `  ${boundary}  ` })],
  ["leading zeros and one place", withFa42({ disposalProceeds: "02600000", reserveRate: "10.0" })],
  ["whole percentages", withFa42({ originalPercent: "60", disposedPercent: "20" })],
  ["n5: a profit of -0", withFa42({ currentProfit: "-0" })],
  ["a signed profit", withFa42({ priorProfit: "-500000.00" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: equityMethodTransition takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(equityMethodTransitionResult(input));
    }
  },
);

it.each(["demo", "copilot"] as const)(
  "%s: r1–r4 break a whole-set rule: 200 with invalid, no model asked",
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

it("equityMethodTransition rejects a sent result, n1–n4, n6, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { reserveRate: _, ...noReserveRate } = fa42.inputs;
  const result = equityMethodTransitionResult(fa42.inputs);
  const bodies = [
    body(fa42.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ investmentIncome: "800000.00" }),
    withSample({ status: "calculated" }),
    body(noReserveRate),
    withSample({ reserveRate: null }),
    withSample({ reserveRate: 10 }),
    withSample({ disposalProceeds: `0${boundary}` }),
    ...errors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
