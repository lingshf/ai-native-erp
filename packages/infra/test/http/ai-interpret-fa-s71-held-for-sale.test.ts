import {
  type HeldForSaleInput,
  heldForSaleClaimValues,
  interpretInstruction,
} from "@erp/core/application";
import {
  fa33Contrasts as cases,
  fa33FieldErrors as errors,
  fa33HeldForSale as fa33,
  fa33RuleBreaks as rules,
  withFa33,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { heldForSaleResult, NEVER } from "../support/demo-answer-cases-held-for-sale.ts";
import { claimExpectations } from "../support/held-for-sale-claim-patterns.ts";

// S71 `heldForSale` (FAMA-64, D1256) AC 5, 6 and 11: only the shown raw inputs are sent, by both
// the demo and the Copilot adapter; the server recomputes the result and sends only its whitelist
// (eleven keys, the claims two), never `status` or D1. The sample and cases a–f are answered in
// full with their own claims only. A broken whole-set rule (rb, rc0, rc1, rall) is a 200 `invalid`
// that reaches no model. A field issue, a sent result or extra or missing keys are a 400, and
// nothing is written.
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
const body = (input: object = fa33.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "heldForSale", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...fa33.inputs, ...change });

/** The sample's claims: the write-down at classification and the reversal. */
const sampleClaims =
  "Claims allowed for this result: At classification it is written down by 50000.00, an impairment loss. 25000.00 is reversed within the impairment recognised since classification, through profit or loss.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "heldForSale")} ${sampleClaims}`,
  context: {
    scope: "heldForSale",
    teaching: true,
    language: "zh",
    input: fa33.inputs,
    result: heldForSaleResult(fa33.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"closingChange"', '"sample"'];

/** The whole outbound context: five keys, the shown inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: HeldForSaleInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as { claims: Record<string, unknown> };
  expect(keys(result)).toEqual([
    "bookValue",
    "classificationNet",
    "classificationImpairment",
    "carryingAmountAfterClassification",
    "closingNet",
    "closingImpairment",
    "reversal",
    "unrecognisedIncrease",
    "closingCarryingAmount",
    "impairmentAllowance",
    "claims",
  ]);
  expect(keys(result.claims)).toEqual(["classification", "remeasurement"]);
  for (const [key, values] of Object.entries(heldForSaleClaimValues))
    expect(values).toContain(result.claims[key]);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: heldForSale sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么只转回 25,000？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["550,000.00", "50,000.00", "转回 25,000.00", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), fa33.inputs, serialized);
  }, 60_000);

/** The sample and cases a–f: every claim value and six of the seven branches. */
const answered: [string, HeldForSaleInput][] = [
  ["sample", fa33.inputs],
  ["a", cases.capped.inputs],
  ["b", cases.impairment.inputs],
  ["c", cases.unchanged.inputs],
  ["d", cases.laterImpairment.inputs],
  ["e", cases.cappedWithoutImpairment.inputs],
  ["f", cases.neither.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample and cases a–f say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(heldForSaleResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

it("heldForSale refuses rb, rc0, rc1 and rall with a 200 invalid, calling no model", async () => {
  const { target, adapter } = await start();
  for (const rule of rules) {
    const response = await target.send("interpret", body(rule.inputs));
    expect(response.status).toBe(200);
    expect(await response.json()).toStrictEqual({
      status: "invalid",
      issues: rule.issues.map((code) => ({ path: [], code })),
    });
  }
  expect(adapter.calls).toEqual([]);
});

/** The page's text as sent: the 20-character boundary, padded text and the widest figures. */
const boundary = "00000000001000000.00";
const spellings: [string, HeldForSaleInput][] = [
  ["the widest reversal", cases.widestReversal.inputs],
  ["the widest write-down", cases.widestImpairment.inputs],
  ["the widest unrecognised increase", cases.widestUnrecognised.inputs],
  ["20 characters with leading zeros", withFa33({ cost: boundary })],
  ["padded with spaces", withFa33({ cost: `  ${boundary}  ` })],
  ["no places, leading zeros, -0", withFa33({ cost: "01000000", priorImpairment: "-0" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: heldForSale takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(heldForSaleResult(input));
    }
  },
);

it("heldForSale rejects a sent result, field issues n1–n3, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { closingCostsToSell: _, ...noClosingCosts } = fa33.inputs;
  const result = heldForSaleResult(fa33.inputs);
  const bodies = [
    body(fa33.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ bookValue: "550000.00" }),
    withSample({ status: "calculated" }),
    body(noClosingCosts),
    withSample({ cost: 1000000 }),
    withSample({ cost: `0${boundary}` }),
    ...errors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
