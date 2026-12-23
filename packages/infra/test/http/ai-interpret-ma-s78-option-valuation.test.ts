import {
  interpretInstruction,
  type OptionValuationInput,
  optionValuationClaimValues,
} from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import {
  ma35Contrasts as cases,
  ma35FieldErrors as errors,
  ma35OptionValuation as ma35,
  ma35RuleBreaks as ruleBreaks,
  withMa35,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { NEVER, optionValuationResult } from "../support/demo-answer-cases-option-valuation.ts";
import { claimExpectations, detailPattern } from "../support/option-valuation-claim-patterns.ts";

// S78 `optionValuation` (FAMA-78, D1312) AC 5: only the five raw inputs are sent, by both the demo
// and the Copilot adapter; the server recomputes the result and sends only its whitelist (eleven
// figures and the two claims), never `status`. The sample and a–f are answered with their own
// claims only. The whole-set rule x is a 200 with `invalid` reaching no model; a field issue
// (n1–n3, x′), a sent result or extra or missing keys are a 400 reaching no model. Nothing is
// written.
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
const body = (input: object = ma35.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "optionValuation", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...ma35.inputs, ...change });

/** The sample's claims: not in the money, with time value, then the detail sentence. */
const sampleClaims =
  "Claims allowed for this result: The stock price 60.00 is not above the strike 62.00, so the call is not in the money; intrinsic value is 0.00. The call is worth 6.45, above its intrinsic value; time value is 6.45. Up price 75.00, down price 48.00; call payoffs 13.00 / 0.00; hedge ratio 0.4815, borrowing 22.44; risk-neutral up probability 0.5111; put value 6.65.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "optionValuation")} ${sampleClaims}`,
  context: {
    scope: "optionValuation",
    teaching: true,
    language: "zh",
    input: ma35.inputs,
    result: optionValuationResult(ma35.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"', '"exact"', '"units"'];
const whitelist = [
  "upPrice",
  "downPrice",
  "upPayoff",
  "downPayoff",
  "hedgeRatio",
  "borrowing",
  "callValue",
  "upProbability",
  "putValue",
  "intrinsicValue",
  "timeValue",
  "claims",
];

/** The whole outbound context: five keys, the five inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: OptionValuationInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as Record<string, unknown> & { claims: Record<string, unknown> };
  expect(keys(result)).toEqual(whitelist);
  expect(keys(result.claims)).toEqual(["moneyness", "timeValue"]);
  for (const [key, values] of Object.entries(optionValuationClaimValues))
    expect(values).toContain(result.claims[key]);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

it("optionValuation is the 97th interpret scope, right after leaseOrBuy", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(110);
  expect(kinds[96]).toBe("optionValuation");
  expect(kinds[95]).toBe("leaseOrBuy");
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: optionValuation sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么看涨期权有时间价值？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["6.45", "22.44", "0.4815", "0.5111", "6.65", "管理会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma35.inputs, serialized);
  }, 60_000);

/** The sample and a–f: all four claim cells and the two boundaries. */
const answered: [string, OptionValuationInput][] = [
  ["sample", ma35.inputs],
  ["a", cases.inTheMoney.inputs],
  ["b", cases.noTimeValue.inputs],
  ["c", cases.worthless.inputs],
  ["d", cases.atTheMoney.inputs],
  ["e", cases.noInterest.inputs],
  ["f", cases.strikeAtUpPrice.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample and a–f say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(optionValuationResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).toMatch(detailPattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

/** The page's text as sent: the 20-character boundary, padded text and normalised spellings. */
const boundary = "00000000000000062.00";
const spellings: [string, OptionValuationInput][] = [
  ["20 characters with leading zeros", withMa35({ strikePrice: boundary })],
  ["padded with spaces", withMa35({ strikePrice: `  ${boundary}  ` })],
  ["leading zeros and one place", withMa35({ riskFreeRate: "03", upMove: "25.0" })],
  ["whole amounts", withMa35({ stockPrice: "60", strikePrice: "62", riskFreeRate: "3" })],
  ["a rate just below the up move", withMa35({ riskFreeRate: "24.99" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: optionValuation takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(optionValuationResult(input));
    }
  },
);

it.each(["demo", "copilot"] as const)(
  "%s: x breaks the whole-set rule: 200 with invalid, no model asked",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const { inputs } of ruleBreaks)
      expect(await askInterpret(target, body(inputs))).toEqual({
        status: "invalid",
        issues: [{ path: [], code: "rate_not_below_up_move" }],
      });
    expect(adapter.calls).toEqual([]);
  },
);

it("optionValuation rejects a sent result, n1–n3, x′, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { riskFreeRate: _, ...noRate } = ma35.inputs;
  const result = optionValuationResult(ma35.inputs);
  const bodies = [
    body(ma35.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ callValue: "6.45" }),
    withSample({ status: "calculated" }),
    body(noRate),
    withSample({ stockPrice: 60 }),
    withSample({ strikePrice: `0${boundary}` }),
    ...errors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
