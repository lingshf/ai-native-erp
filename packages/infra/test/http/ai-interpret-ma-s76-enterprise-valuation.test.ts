import {
  type EnterpriseValuationInput,
  enterpriseValuationClaimValues,
  interpretInstruction,
} from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import {
  ma32Contrasts as cases,
  ma32EnterpriseValuation as ma32,
  ma32FieldErrors as errors,
  ma32RuleBreaks as ruleBreaks,
  withMa32,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import {
  enterpriseValuationResult,
  NEVER,
} from "../support/demo-answer-cases-enterprise-valuation.ts";
import { claimExpectations } from "../support/enterprise-valuation-claim-patterns.ts";

// S76 `enterpriseValuation` (FAMA-73, D1299) AC 5: only the six raw inputs are sent, by both the
// demo and the Copilot adapter; the server recomputes the result and sends only its whitelist
// (nine keys, the claims two), never `status`. The sample, a–e, t1 and t2 are answered with their
// own claims only. The whole-set rule n4 is a 200 with `invalid` reaching no model; a field issue
// (n1–n3, n4′), a sent result or extra or missing keys (n3′) are a 400 reaching no model. Nothing
// is written.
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
const body = (input: object = ma32.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "enterpriseValuation", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...ma32.inputs, ...change });

/** The sample's claims: the terminal value dominates, the equity is positive. */
const sampleClaims =
  "Claims allowed for this result: The terminal value's present value of 12622.09 is above the 1725.01 total present value of the forecast years, so most of the value comes after them. The entity value of 14347.10 less net debt of 3000.00 gives an equity value of 11347.10.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "enterpriseValuation")} ${sampleClaims}`,
  context: {
    scope: "enterpriseValuation",
    teaching: true,
    language: "zh",
    input: ma32.inputs,
    result: enterpriseValuationResult(ma32.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"'];
const whitelist = [
  "presentValue1",
  "presentValue2",
  "presentValue3",
  "forecastPresentValue",
  "terminalValue",
  "terminalPresentValue",
  "entityValue",
  "equityValue",
  "claims",
];

/** The whole outbound context: five keys, the six inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: EnterpriseValuationInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as { claims: Record<string, unknown> };
  expect(keys(result)).toEqual(whitelist);
  expect(keys(result.claims)).toEqual(["terminal", "equity"]);
  for (const [key, values] of Object.entries(enterpriseValuationClaimValues))
    expect(values).toContain(result.claims[key]);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

it("enterpriseValuation is the 93rd interpret scope", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(93);
  expect(kinds[92]).toBe("enterpriseValuation");
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: enterpriseValuation sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么企业价值主要来自预测期以后？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["12,622.09", "1,725.01", "14,347.10", "11,347.10", "管理会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma32.inputs, serialized);
  }, 60_000);

/** The sample, a–e, t1 and t2: all four claim cells. */
const answered: [string, EnterpriseValuationInput][] = [
  ["sample", ma32.inputs],
  ["a", cases.highWacc.inputs],
  ["b", cases.heavyDebt.inputs],
  ["c", cases.netAssets.inputs],
  ["d", cases.zeroEquity.inputs],
  ["e", cases.negativeYear.inputs],
  ["t1", cases.exactTerminal.inputs],
  ["t2 up", cases.halfCentUp.inputs],
  ["t2 down", cases.halfCentDown.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample, a–e, t1 and t2 say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(enterpriseValuationResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

/** The page's text as sent: the 20-character boundary, padded text and normalised spellings. */
const boundary = "00000000000003000.00";
const spellings: [string, EnterpriseValuationInput][] = [
  ["20 characters with leading zeros", withMa32({ netDebt: boundary })],
  ["padded with spaces", withMa32({ netDebt: `  ${boundary}  ` })],
  ["leading zeros and one place", withMa32({ wacc: "010", growthRate: "5.0" })],
  ["whole amounts", withMa32({ fcf1: "600", netDebt: "3000" })],
  ["zeros as -0", withMa32({ growthRate: "-0", netDebt: "-0" })],
  [
    "n2′ at the field bounds",
    withMa32({ fcf1: "-999999.99", fcf2: "0", netDebt: "-999999999.99" }),
  ],
];
it.each(["demo", "copilot"] as const)(
  "%s: enterpriseValuation takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(enterpriseValuationResult(input));
    }
  },
);

it.each(["demo", "copilot"] as const)(
  "%s: n4 breaks the whole-set rule: 200 with invalid, no model asked",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const { inputs } of ruleBreaks)
      expect(await askInterpret(target, body(inputs))).toEqual({
        status: "invalid",
        issues: [{ path: [], code: "growth_not_below_wacc" }],
      });
    expect(adapter.calls).toEqual([]);
  },
);

it("enterpriseValuation rejects a sent result, n1–n3, n4′, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { netDebt: _, ...noNetDebt } = ma32.inputs;
  const result = enterpriseValuationResult(ma32.inputs);
  const bodies = [
    body(ma32.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ entityValue: "14347.10" }),
    withSample({ status: "calculated" }),
    body(noNetDebt),
    withSample({ fcf1: 600 }),
    withSample({ netDebt: `0${boundary}` }),
    ...errors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
