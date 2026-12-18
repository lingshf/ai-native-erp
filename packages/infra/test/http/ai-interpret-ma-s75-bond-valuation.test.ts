import {
  type BondValuationInput,
  bondValuationClaimValues,
  interpretInstruction,
} from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import {
  ma30Contrasts as cases,
  ma30FieldErrors as errors,
  ma30BondValuation as ma30,
  withMa30,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { claimExpectations } from "../support/bond-valuation-claim-patterns.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { bondValuationResult, NEVER } from "../support/demo-answer-cases-bond-valuation.ts";

// S75 `bondValuation` (FAMA-71, D1285) AC 5: only the five raw inputs are sent, by both the demo
// and the Copilot adapter; the server recomputes the result and sends only its whitelist (six
// keys, the claims two), never `status`. The sample, cases a–h and t2 are answered with their own
// claims only. A field issue (n1–n3), a sent result or extra or missing keys (n3′) are a 400
// reaching no model; there is no whole-set rule. Nothing is written.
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
const body = (input: object = ma30.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "bondValuation", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...ma30.inputs, ...change });

/** The sample's claims: valued at a discount, yet worth buying. */
const sampleClaims =
  "Claims allowed for this result: The bond's value of 924.18 is below its face value of 1000.00, so it is valued at a discount. The value is 4.18 above the market price of 920.00, so on this page's basis the bond is worth buying.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "bondValuation")} ${sampleClaims}`,
  context: {
    scope: "bondValuation",
    teaching: true,
    language: "zh",
    input: ma30.inputs,
    result: bondValuationResult(ma30.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"'];

/** The whole outbound context: five keys, the five inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: BondValuationInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as { claims: Record<string, unknown> };
  expect(keys(result)).toEqual([
    "annualInterest",
    "interestPresentValue",
    "principalPresentValue",
    "bondValue",
    "valueLessPrice",
    "claims",
  ]);
  expect(keys(result.claims)).toEqual(["pricing", "decision"]);
  for (const [key, values] of Object.entries(bondValuationClaimValues))
    expect(values).toContain(result.claims[key]);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

it("bondValuation is the 91st interpret scope", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(91);
  expect(kinds[90]).toBe("bondValuation");
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: bondValuation sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么折价的债券也值得购买？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["924.18", "4.18", "620.92", "管理会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma30.inputs, serialized);
  }, 60_000);

/** The sample, cases a–h and t2, with the fixed witnesses: all nine branches. */
const answered: [string, BondValuationInput][] = [
  ["sample", ma30.inputs],
  ["a", cases.par.inputs],
  ["b", cases.premium.inputs],
  ["c", cases.equalPrice.inputs],
  ["d", cases.noDiscount.inputs],
  ["e", cases.zeroCoupon.inputs],
  ["f", cases.oneYear.inputs],
  ["g", cases.thirtyYears.inputs],
  ["h", cases.parEqual.inputs],
  ["t2", cases.roundedPar.inputs],
  ["premium × equal", cases.premiumEqual.inputs],
  ["par × notWorth", cases.parNotWorth.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample, cases a–h and t2 say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(bondValuationResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

/** The page's text as sent: the 20-character boundary, padded text and the widest figures. */
const boundary = "00000000000000920.00";
const spellings: [string, BondValuationInput][] = [
  ["the widest value", cases.w1.inputs],
  ["the lowest difference", cases.w2.inputs],
  ["20 characters with leading zeros", withMa30({ price: boundary })],
  ["padded with spaces", withMa30({ price: `  ${boundary}  ` })],
  [
    "one place, leading zeros, -0",
    withMa30({ couponRate: "08.0", discountRate: "10", years: "05" }),
  ],
  ["a zero rate as -0", withMa30({ couponRate: "-0" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: bondValuation takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(bondValuationResult(input));
    }
  },
);

it("bondValuation rejects a sent result, n1–n3, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { price: _, ...noPrice } = ma30.inputs;
  const result = bondValuationResult(ma30.inputs);
  const bodies = [
    body(ma30.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ bondValue: "924.18" }),
    withSample({ status: "calculated" }),
    body(noPrice),
    withSample({ faceValue: 1000 }),
    withSample({ price: `0${boundary}` }),
    ...errors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
