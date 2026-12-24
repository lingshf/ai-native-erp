import {
  interpretInstruction,
  type SustainableGrowthInput,
  sustainableGrowthClaimValues,
} from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import {
  ma36Contrasts as cases,
  ma36FieldErrors as errors,
  ma36RuleBreaks as ruleBreaks,
  ma36SustainableGrowth as ma36,
  withMa36,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { NEVER, sustainableGrowthResult } from "../support/demo-answer-cases-sustainable-growth.ts";
import { claimExpectations, methodPattern } from "../support/sustainable-growth-claim-patterns.ts";

// S79 `sustainableGrowth` (FAMA-80, D1316) AC 5: only the five raw inputs are sent, by both the
// demo and the Copilot adapter; the server recomputes the result and sends only its whitelist
// (three figures and the claim), never `status`. The sample and a–f′ are answered with their own
// claim only. The whole-set rule f is a 200 with `invalid` reaching no model; a field issue
// (n1–n4), a sent result or extra or missing keys are a 400 reaching no model. Nothing is written.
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
const body = (input: object = ma36.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "sustainableGrowth", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...ma36.inputs, ...change });

/** The sample's claims: the method sentence, then retention closing the gap. */
const sampleClaims =
  "Claims allowed for this result: Return on equity is 20.00%, so the sustainable growth rate is 20.00% × 40.00% ÷ (1 − 20.00% × 40.00%) = 8.70%. Planned growth of 12.00% exceeds the 8.70% sustainable rate; with the other ratios unchanged, retention must rise to 53.57%.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "sustainableGrowth")} ${sampleClaims}`,
  context: {
    scope: "sustainableGrowth",
    teaching: true,
    language: "zh",
    input: ma36.inputs,
    result: sustainableGrowthResult(ma36.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"', '"exact"', '"units"'];
const whitelist = ["returnOnEquity", "sustainableGrowth", "requiredRetention", "claims"];

/** The whole outbound context: five keys, the five inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: SustainableGrowthInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as Record<string, unknown> & { claims: Record<string, unknown> };
  expect(keys(result)).toEqual(whitelist);
  expect(keys(result.claims)).toEqual(["gap"]);
  expect(sustainableGrowthClaimValues.gap).toContain(result.claims.gap);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

it("sustainableGrowth is the 99th interpret scope, right after businessCombination", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(114);
  expect(kinds[98]).toBe("sustainableGrowth");
  expect(kinds[97]).toBe("businessCombination");
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: sustainableGrowth sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么计划增长率超过了可持续增长率？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["20.00%", "8.70%", "53.57%", "管理会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma36.inputs, serialized);
  }, 60_000);

/** The sample and a–f′: all three claim values, both equality boundaries and c′. */
const answered: [string, SustainableGrowthInput][] = [
  ["sample", ma36.inputs],
  ["a", cases.within.inputs],
  ["b", cases.cannotClose.inputs],
  ["c", cases.equalToRate.inputs],
  ["c′", cases.shownEqual.inputs],
  ["d", cases.fullRetention.inputs],
  ["e", cases.noRetention.inputs],
  ["f′", cases.belowRule.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample and a–f′ say only their own claim",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(sustainableGrowthResult(input).claims);
      expect(said, name).toMatch(own);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).toMatch(methodPattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

/** The page's text as sent: the 20-character boundary, padded text and normalised spellings. */
const boundary = "00000000000000012.00";
const spellings: [string, SustainableGrowthInput][] = [
  ["20 characters with leading zeros", withMa36({ plannedGrowth: boundary })],
  ["padded with spaces", withMa36({ plannedGrowth: `  ${boundary}  ` })],
  ["leading zeros and one place", withMa36({ plannedGrowth: "012", retentionRatio: "40.0" })],
  ["whole numbers", withMa36({ profitMargin: "10", assetTurnover: "1", equityMultiplier: "2" })],
  ["just below the whole-set rule", cases.belowRule.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: sustainableGrowth takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(sustainableGrowthResult(input));
    }
  },
);

it.each(["demo", "copilot"] as const)(
  "%s: f breaks the whole-set rule: 200 with invalid, no model asked",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const { inputs } of ruleBreaks)
      expect(await askInterpret(target, body(inputs))).toEqual({
        status: "invalid",
        issues: [{ path: [], code: "retained_roe_not_below_one" }],
      });
    expect(adapter.calls).toEqual([]);
  },
);

it("sustainableGrowth rejects a sent result, n1–n4, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { plannedGrowth: _, ...noGrowth } = ma36.inputs;
  const result = sustainableGrowthResult(ma36.inputs);
  const bodies = [
    body(ma36.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ sustainableGrowth: "8.70" }),
    withSample({ status: "calculated" }),
    body(noGrowth),
    withSample({ profitMargin: 10 }),
    withSample({ plannedGrowth: `0${boundary}` }),
    ...errors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
