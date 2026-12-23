import {
  type ConvertibleBondFinancingInput,
  convertibleBondClaimValues,
  interpretInstruction,
} from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import {
  ma39Contrasts as cases,
  ma39ConvertibleBond as ma39,
  ma39FieldErrors as errors,
  ma39RuleBreaks as ruleBreaks,
  withMa39,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { claimExpectations, methodPattern } from "../support/convertible-bond-claim-patterns.ts";
import { convertibleBondResult, NEVER } from "../support/demo-answer-cases-convertible-bond.ts";

// S81 `convertibleBond` (FAMA-85, D1327) AC 5: only the twelve raw inputs are sent, by both the
// demo and the Copilot adapter; the server recomputes the result and sends only its whitelist
// (seven call-year figures and the two claims), never `status` or the year table. The sample,
// a–e, h, h′, h″, t, q and k10 are answered with their own claims only. The whole-set rules
// r1–r5 and r3′ are a 200 with `invalid` reaching no model; a field issue (n1–n7), a sent result
// or extra or missing keys are a 400 reaching no model. Nothing is written.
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
const body = (input: object = ma39.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "convertibleBond", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...ma39.inputs, ...change });

/** The sample's claims: the method sentence, then converting and within the range, ungrouped. */
const sampleClaims =
  "Claims allowed for this result: Coupon 100.00 a year; floor value 1402.59 at year 8; the investor's IRR, the pre-tax cost, is 13.14%; pre-tax cost of equity = 15.00% ÷ (1 − 25.00%) = 20.00%. At year 8 the conversion value 1402.59 is above the call price 1050.00, so the investor converts. On this page's basis, the pre-tax cost 13.14% is above the straight-bond rate 12.00% and below the pre-tax cost of equity 20.00%: within the acceptable range.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "convertibleBond")} ${sampleClaims}`,
  context: {
    scope: "convertibleBond",
    teaching: true,
    language: "zh",
    input: ma39.inputs,
    result: convertibleBondResult(ma39.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"', '"exact"', '"units"', '"years"'];
const whitelist = [
  "coupon",
  "straightValueAtCall",
  "conversionValueAtCall",
  "floorValueAtCall",
  "investorReceives",
  "preTaxCost",
  "preTaxEquityCost",
  "claims",
];

/** The whole outbound context: five keys, the twelve inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: ConvertibleBondFinancingInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as Record<string, unknown> & { claims: Record<string, unknown> };
  expect(keys(result)).toEqual(whitelist);
  expect(keys(result.claims)).toEqual(["conversion", "range"]);
  expect(convertibleBondClaimValues.conversion).toContain(result.claims.conversion);
  expect(convertibleBondClaimValues.range).toContain(result.claims.range);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

it("convertibleBond is the 104th interpret scope, right after definedBenefitPlan", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(107);
  expect(kinds[103]).toBe("convertibleBond");
  expect(kinds[102]).toBe("definedBenefitPlan");
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: convertibleBond sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么投资者选择转换？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["1,402.59", "13.14%", "20.00%", "投资者选择转换", "管理会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma39.inputs, serialized);
  }, 60_000);

/** The sample, a–e, h, h′, h″, t, q and k10: all six claim combinations and every boundary. */
const answered: [string, ConvertibleBondFinancingInput][] = [
  ["sample", ma39.inputs],
  ["a", cases.slowGrowth.inputs],
  ["b", cases.redeemed.inputs],
  ["c", cases.doubleRatio.inputs],
  ["d", cases.highCoupon.inputs],
  ["e", cases.redeemedWithin.inputs],
  ["h", cases.atStraightRate.inputs],
  ["h′", cases.justAbove.inputs],
  ["h″", cases.justBelow.inputs],
  ["t", cases.atEquityCost.inputs],
  ["q", cases.atCallPrice.inputs],
  ["k10", cases.atMaturity.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample, a–e, h, h′, h″, t, q and k10 say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(convertibleBondResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).toMatch(methodPattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

/** The page's text as sent: the 20-character boundary, padded text and normalised spellings. */
const boundary = "00000000000000012.00";
const spellings: [string, ConvertibleBondFinancingInput][] = [
  ["20 characters with leading zeros", withMa39({ straightRate: boundary })],
  ["padded with spaces", withMa39({ straightRate: `  ${boundary}  ` })],
  ["leading zeros and one place", withMa39({ couponRate: "010", taxRate: "25.0" })],
  ["whole numbers with leading zeros", withMa39({ term: "010", conversionRatio: "040" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: convertibleBond takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(convertibleBondResult(input));
    }
  },
);

it.each(["demo", "copilot"] as const)(
  "%s: r1–r5 and r3′ break a whole-set rule: 200 with invalid, no model asked",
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

it("convertibleBond rejects a sent result, n1–n7, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { conversionRatio: _, ...noRatio } = ma39.inputs;
  const result = convertibleBondResult(ma39.inputs);
  const bodies = [
    body(ma39.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ preTaxCost: "13.14" }),
    withSample({ years: [] }),
    withSample({ status: "calculated" }),
    body(noRatio),
    withSample({ term: 10 }),
    withSample({ straightRate: `0${boundary}` }),
    ...errors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
