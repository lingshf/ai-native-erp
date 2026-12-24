import {
  type BusinessCombinationInput,
  businessCombinationClaimValues,
  interpretInstruction,
} from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import {
  fa39Contrasts as cases,
  fa39FieldErrors as errors,
  fa39BusinessCombination as fa39,
  withFa39,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { claimExpectations } from "../support/business-combination-claim-patterns.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import {
  businessCombinationResult,
  NEVER,
} from "../support/demo-answer-cases-business-combination.ts";

// S79 `businessCombination` (FAMA-79, D1315) AC 5: only the six raw inputs are sent, by both the
// demo and the Copilot adapter; the server recomputes the result and sends only its whitelist (ten
// keys, the other type's figures null, the claims two), never `status` and never the entry. The
// sample and a–h are answered with their own claims only. With no whole-set rule, a field issue
// (n1–n4), an unknown `controlType`, a sent result or extra or missing keys are a 400 reaching no
// model. Nothing is written.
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
const body = (input: object = fa39.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "businessCombination", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...fa39.inputs, ...change });

/** The sample's claims: not under common control, the cost above the share. */
const sampleClaims =
  "Claims allowed for this result: Not under common control: the investment is carried at the 9000000.00 cost; the share of net assets at fair value is 8000000.00 and the non-controlling interest 2000000.00. The 9000000.00 cost exceeds the 8000000.00 share, so the 1000000.00 difference is goodwill in the consolidated statements.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "businessCombination")} ${sampleClaims}`,
  context: {
    scope: "businessCombination",
    teaching: true,
    language: "zh",
    input: fa39.inputs,
    result: businessCombinationResult(fa39.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"', '"entries"', '"account"', '"side"'];
const whitelist = [
  "fairShare",
  "goodwill",
  "bargainGain",
  "nonControllingInterest",
  "bookShare",
  "difference",
  "premiumReduced",
  "retainedReduced",
  "premiumAdded",
  "claims",
];
const nonCommonOnly = whitelist.slice(0, 4);
const commonOnly = whitelist.slice(4, 9);

/** The whole outbound context: five keys, the six inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: BusinessCombinationInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as Record<string, unknown> & { claims: Record<string, unknown> };
  expect(keys(result)).toEqual(whitelist);
  expect(keys(result.claims)).toEqual(["controlType", "consideration"]);
  for (const [key, values] of Object.entries(businessCombinationClaimValues))
    expect(values).toContain(result.claims[key]);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

it("businessCombination is the 98th interpret scope", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(114);
  expect(kinds[97]).toBe("businessCombination");
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: businessCombination sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么确认商誉？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["9,000,000.00", "8,000,000.00", "1,000,000.00", "2,000,000.00"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), fa39.inputs, serialized);
  }, 60_000);

it.each(["demo", "copilot"] as const)(
  "%s: a, under common control, sends the four fair-value figures as null",
  async (mode) => {
    const { target, adapter } = await start(mode);
    const { inputs } = cases.common;
    expect(await askInterpret(target, body(inputs))).toMatchObject({ status: "answer" });
    const context = sentContext(adapter.calls[0]);
    const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
    expectPrivate(context, inputs, [JSON.stringify(context), ...sent]);
    const result = context.result as Record<string, unknown>;
    for (const key of nonCommonOnly) expect(result[key], key).toBeNull();
    expect(commonOnly.map((key) => result[key])).toEqual([
      "6400000.00",
      "2600000.00",
      "500000.00",
      "2100000.00",
      "0.00",
    ]);
  },
);

/** The sample and a–h: all four claim cells and both types. */
const answered: [string, BusinessCombinationInput][] = [
  ["sample", fa39.inputs],
  ["a", cases.common.inputs],
  ["b", cases.bargain.inputs],
  ["c", cases.premiumAdded.inputs],
  ["d", cases.equalFairShare.inputs],
  ["d′", cases.equalBookShare.inputs],
  ["e", cases.enoughPremium.inputs],
  ["f", cases.whole.inputs],
  ["g", cases.rounding.inputs],
  ["h", cases.noNetAssets.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample and a–h say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(businessCombinationResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

/** The page's text as sent: the 20-character boundary, padded text and normalised spellings. */
const boundary = "00000000000500000.00";
const spellings: [string, BusinessCombinationInput][] = [
  ["20 characters with leading zeros", withFa39({ sharePremium: boundary })],
  ["padded with spaces", withFa39({ sharePremium: `  ${boundary}  ` })],
  ["leading zeros and one place", withFa39({ sharePercent: "080.0" })],
  ["whole amounts", withFa39({ consideration: "9000000", bookNetAssets: "8000000" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: businessCombination takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(businessCombinationResult(input));
    }
  },
);

it("businessCombination rejects a sent result, n1–n4, an unknown type, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { controlType: _, ...noControlType } = fa39.inputs;
  const result = businessCombinationResult(fa39.inputs);
  const bodies = [
    body(fa39.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ goodwill: "1000000.00" }),
    withSample({ status: "calculated" }),
    body(noControlType),
    withSample({ controlType: "merger" }),
    withSample({ sharePercent: 80 }),
    withSample({ sharePremium: `0${boundary}` }),
    ...errors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
