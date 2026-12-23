import {
  type FairValueMeasurementInput,
  fairValueMeasurementClaimValues,
  interpretInstruction,
} from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import {
  fa40Contrasts as cases,
  fa40FieldErrors as errors,
  fa40FairValueMeasurement as fa40,
  fa40RuleBreaks as ruleBreaks,
  withFa40,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import {
  fairValueMeasurementResult,
  NEVER,
} from "../support/demo-answer-cases-fair-value-measurement.ts";
import { claimExpectations } from "../support/fair-value-measurement-claim-patterns.ts";

// S80 `fairValueMeasurement` (FAMA-82, D1321) AC 5: only the seven raw inputs are sent, by both
// the demo and the Copilot adapter; the server recomputes the result and sends only its whitelist
// (five amounts, the market used and the one claim), never `status`. The sample, a–c, d′, e′, f
// and g are answered with their own claim only. The whole-set rules d and e are a 200 with
// `invalid` reaching no model; a field issue (n1–n4), an unknown `principalMarket`, a sent result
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
const body = (input: object = fa40.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "fairValueMeasurement", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...fa40.inputs, ...change });

/** The sample's claim: market B is the most advantageous, its fair value below market A's. */
const sampleClaims =
  "Claims allowed for this result: With no principal market, market B is the most advantageous: its 22.00 net after transaction and transport costs beats market A's 21.00. Fair value is its 25.00 price less 2.00 transport, 23.00, below market A's 24.00: transaction costs only pick the market and are not part of fair value.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "fairValueMeasurement")} ${sampleClaims}`,
  context: {
    scope: "fairValueMeasurement",
    teaching: true,
    language: "zh",
    input: fa40.inputs,
    result: fairValueMeasurementResult(fa40.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"', '"units"', '"cents"'];
const inputKeys = [
  "principalMarket",
  "priceA",
  "transactionCostA",
  "transportCostA",
  "priceB",
  "transactionCostB",
  "transportCostB",
];
const whitelist = [
  "netA",
  "netB",
  "priceLessTransportA",
  "priceLessTransportB",
  "fairValue",
  "market",
  "claims",
];

/** The whole outbound context: five keys, the seven inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: FairValueMeasurementInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(inputKeys);
  const result = context.result as Record<string, unknown> & { claims: Record<string, unknown> };
  expect(keys(result)).toEqual(whitelist);
  expect(["A", "B"]).toContain(result.market);
  expect(keys(result.claims)).toEqual(["basis"]);
  expect(fairValueMeasurementClaimValues.basis).toContain(result.claims.basis);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

it("fairValueMeasurement is the 101st interpret scope, right after shortTermFinancing", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(107);
  expect(kinds[100]).toBe("fairValueMeasurement");
  expect(kinds[99]).toBe("shortTermFinancing");
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: fairValueMeasurement sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么公允价值是 23.00？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["22.00", "21.00", "23.00", "24.00", "最有利市场", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), fa40.inputs, serialized);
  }, 60_000);

/** The sample, a–c, d′, e′, f and g: all four claim values and the equality edges. */
const answered: [string, FairValueMeasurementInput][] = [
  ["sample", fa40.inputs],
  ["a", cases.principalA.inputs],
  ["b", cases.principalB.inputs],
  ["c", cases.cheaperA.inputs],
  ["d′", cases.tiedPrincipalA.inputs],
  ["e′", cases.oneCent.inputs],
  ["f", cases.equalPrices.inputs],
  ["g", cases.principalBLower.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample, a–c, d′, e′, f and g say only their own claim",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(fairValueMeasurementResult(input).claims);
      expect(said, name).toMatch(own);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

/** The page's text as sent: the 20-character boundary, padded text and normalised spellings. */
const boundary = "00000000000000026.00";
const spellings: [string, FairValueMeasurementInput][] = [
  ["20 characters with leading zeros", withFa40({ priceA: boundary })],
  ["padded with spaces", withFa40({ priceA: `  ${boundary}  ` })],
  ["leading zeros and one place", withFa40({ priceA: "026", transactionCostB: "1.0" })],
  ["whole amounts", withFa40({ priceB: "25", transportCostB: "2" })],
  ["one cent inside the whole-set rule", cases.oneCent.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: fairValueMeasurement takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(fairValueMeasurementResult(input));
    }
  },
);

it.each(["demo", "copilot"] as const)(
  "%s: d and e break a whole-set rule: 200 with invalid, no model asked",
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

it("fairValueMeasurement rejects a sent result, n1–n4, an unknown market, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { principalMarket: _, ...noPrincipalMarket } = fa40.inputs;
  const result = fairValueMeasurementResult(fa40.inputs);
  const bodies = [
    body(fa40.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ fairValue: "23.00" }),
    withSample({ status: "calculated" }),
    body(noPrincipalMarket),
    withSample({ principalMarket: "both" }),
    withSample({ principalMarket: null }),
    withSample({ priceA: 26 }),
    withSample({ priceA: `0${boundary}` }),
    ...errors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
