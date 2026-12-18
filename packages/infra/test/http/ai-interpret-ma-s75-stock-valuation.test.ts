import {
  interpretInstruction,
  type StockValuationInput,
  stockValuationClaimValues,
} from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import {
  ma31Contrasts as cases,
  ma31FieldErrors as errors,
  ma31RuleBreaks as ruleBreaks,
  ma31StockValuation as ma31,
  withMa31,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { NEVER, stockValuationResult } from "../support/demo-answer-cases-stock-valuation.ts";
import { claimExpectations } from "../support/stock-valuation-claim-patterns.ts";

// S75 `stockValuation` (FAMA-72, D1290) AC 5: only the four raw inputs are sent, by both the demo
// and the Copilot adapter; the server recomputes the result and sends only its whitelist (four
// keys, the claims two), never `status`. The sample and its contrasts are answered with their own
// claims only. The whole-set rule n4 is a 200 with `invalid` reaching no model; a field issue
// (n1–n3), a sent result or extra or missing keys are a 400 reaching no model. Nothing is written.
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
const body = (input: object = ma31.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "stockValuation", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...ma31.inputs, ...change });

/** The sample's claims: the constant-growth model, worth buying. */
const sampleClaims =
  "Claims allowed for this result: Dividends grow at 5.00% a year, so under the constant-growth model the share's value of 42.00 is next year's dividend divided by the required return of 10.00% less the growth rate. The value is 2.00 above the market price of 40.00, so on this page's basis the share is worth buying.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "stockValuation")} ${sampleClaims}`,
  context: {
    scope: "stockValuation",
    teaching: true,
    language: "zh",
    input: ma31.inputs,
    result: stockValuationResult(ma31.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"'];

/** The whole outbound context: five keys, the four inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: StockValuationInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as { claims: Record<string, unknown> };
  expect(keys(result)).toEqual(["nextDividend", "shareValue", "valueLessPrice", "claims"]);
  expect(keys(result.claims)).toEqual(["growth", "decision"]);
  for (const [key, values] of Object.entries(stockValuationClaimValues))
    expect(values).toContain(result.claims[key]);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

it("stockValuation is the 92nd interpret scope", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(92);
  expect(kinds[91]).toBe("stockValuation");
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: stockValuation sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么这只股票值得购买？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["42.00", "2.00", "2.10", "管理会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma31.inputs, serialized);
  }, 60_000);

/** The sample and every contrast: all six branches. */
const answered: [string, StockValuationInput][] = [
  ["sample", ma31.inputs],
  ...Object.entries(cases).map(([name, { inputs }]): [string, StockValuationInput] => [
    name,
    inputs,
  ]),
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample and its contrasts say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(stockValuationResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

/** The page's text as sent: the 20-character boundary, padded text and normalised spellings. */
const boundary = "00000000000000040.00";
const spellings: [string, StockValuationInput][] = [
  ["20 characters with leading zeros", withMa31({ price: boundary })],
  ["padded with spaces", withMa31({ price: `  ${boundary}  ` })],
  ["leading zeros and one place", withMa31({ growthRate: "05", requiredReturn: "10.0" })],
  ["a zero growth rate as -0", withMa31({ growthRate: "-0" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: stockValuation takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(stockValuationResult(input));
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
        issues: [{ path: [], code: "growth_not_below_return" }],
      });
    expect(adapter.calls).toEqual([]);
  },
);

it("stockValuation rejects a sent result, n1–n3, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { price: _, ...noPrice } = ma31.inputs;
  const result = stockValuationResult(ma31.inputs);
  const bodies = [
    body(ma31.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ shareValue: "42.00" }),
    withSample({ status: "calculated" }),
    body(noPrice),
    withSample({ dividend: 2 }),
    withSample({ price: `0${boundary}` }),
    ...errors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
