import {
  interpretInstruction,
  type NonmonetaryExchangeInput,
  nonmonetaryExchangeClaimValues,
} from "@erp/core/application";
import {
  fa31Contrasts as cases,
  fa31FieldErrors as errors,
  fa31NonmonetaryExchange as fa31,
  fa31RuleCases as rules,
  withFa31,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import {
  NEVER,
  nonmonetaryExchangeResult,
} from "../support/demo-answer-cases-nonmonetary-exchange.ts";
import { claimExpectations } from "../support/nonmonetary-exchange-claim-patterns.ts";

// S70 `nonmonetaryExchange` (FAMA-62, D1240) AC 4, 6 and 8: only the shown raw inputs are sent,
// by both the demo and the Copilot adapter; the server recomputes the result and sends only its
// whitelist (six keys; the comparison null or two, the claims two), never `status`, the entry or
// the total. The sample and cases b, c, f and k are answered in full with their own claims only.
// A broken whole-set rule (r=, k1, k3) is a 200 `invalid` that reaches no model. A field issue,
// the hidden boot, a sent result or extra or missing keys are a 400, and nothing is written.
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
const body = (input: object = fa31.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "nonmonetaryExchange", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...fa31.inputs, ...change });

/** The sample's claims: fair value basis, the gain, the carrying-amount comparison. */
const sampleClaims =
  "Claims allowed for this result: With commercial substance and a reliably measurable fair value, it is measured at fair value: the cost of the asset received = the fair value given up + boot paid − boot received + related taxes = 810000.00. The fair value is above the carrying amount; the 150000.00 difference is credited to asset disposal gains and losses. For comparison, at carrying amount the cost would be 660000.00.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "nonmonetaryExchange")} ${sampleClaims}`,
  context: {
    scope: "nonmonetaryExchange",
    teaching: true,
    language: "zh",
    input: fa31.inputs,
    result: nonmonetaryExchangeResult(fa31.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"entries"', '"total"', '"sample"'];

/** The whole outbound context: five keys, the shown inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: NonmonetaryExchangeInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as { alternative: unknown; claims: Record<string, unknown> };
  expect(keys(result)).toEqual(["basis", "bootRatio", "cost", "gain", "alternative", "claims"]);
  if (result.alternative !== null) expect(keys(result.alternative)).toEqual(["cost", "gain"]);
  expect(keys(result.claims)).toEqual(["basis", "gainLoss"]);
  for (const [key, values] of Object.entries(nonmonetaryExchangeClaimValues))
    expect(values).toContain(result.claims[key]);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: nonmonetaryExchange sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "换入资产成本为什么是 810,000？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["6.25%", "810,000.00", "150,000.00", "660,000.00", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), fa31.inputs, serialized);
  }, 60_000);

/** The sample and cases b, c, f and k: the four claim combinations and the missing comparison. */
const answered: [string, NonmonetaryExchangeInput][] = [
  ["sample", fa31.inputs],
  ["b", cases.loss.inputs],
  ["c", cases.carryingBasis.inputs],
  ["f", cases.noGainLoss.inputs],
  ["k", cases.alternativeMissing.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample and cases b, c, f, k say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(nonmonetaryExchangeResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

it("nonmonetaryExchange refuses r=, k1 and k3 with a 200 invalid, calling no model", async () => {
  const { target, adapter } = await start();
  for (const rule of [rules.paidQuarter, rules.carryingZero, rules.bothRules]) {
    const response = await target.send("interpret", body(rule.inputs));
    expect(response.status).toBe(200);
    expect(await response.json()).toStrictEqual({
      status: "invalid",
      issues: rule.codes.map((code) => ({ path: [], code })),
    });
  }
  expect(adapter.calls).toEqual([]);
});

/** The page's text as sent: the 20-character boundary, padded text and the widest figures. */
const boundary = "00000000000750000.00";
const spellings: [string, NonmonetaryExchangeInput][] = [
  ["the widest cost", cases.widestCost.inputs],
  ["the widest boot received", cases.widestReceived.inputs],
  ["20 characters with leading zeros", withFa31({ fairValue: boundary })],
  ["padded with spaces", withFa31({ fairValue: `  ${boundary}  ` })],
  ["no places, leading zeros", withFa31({ carryingAmount: "0600000", fees: "0" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: nonmonetaryExchange takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(nonmonetaryExchangeResult(input));
    }
  },
);

it("nonmonetaryExchange rejects the hidden boot, a sent result, field issues, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { fees: _, ...noFees } = fa31.inputs;
  const { boot: __, ...noBoot } = fa31.inputs;
  const result = nonmonetaryExchangeResult(fa31.inputs);
  const bodies = [
    body(fa31.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ entries: [] }),
    withSample({ status: "calculated" }),
    withSample({ bootDirection: "none" }),
    body(noFees),
    body(noBoot),
    withSample({ fairValue: 750000 }),
    withSample({ bootDirection: "both" }),
    withSample({ fairValueBasis: true }),
    withSample({ fairValue: `0${boundary}` }),
    ...errors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
