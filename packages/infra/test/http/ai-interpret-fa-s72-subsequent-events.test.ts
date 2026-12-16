import {
  interpretInstruction,
  type SubsequentEventsInput,
  subsequentEventsClaimValues,
} from "@erp/core/application";
import {
  fa34Contrasts as cases,
  fa34FieldErrors as errors,
  fa34SubsequentEvents as fa34,
  withFa34,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { NEVER, subsequentEventsResult } from "../support/demo-answer-cases-subsequent-events.ts";
import { claimExpectations } from "../support/subsequent-events-claim-patterns.ts";

// S72 `subsequentEvents` (FAMA-66, D1261) AC 4–6: only the five shown raw inputs are sent, by both
// the demo and the Copilot adapter; the server recomputes the result and sends only its whitelist
// (six keys, the claims two), never `status`. The sample and cases a–f are answered with their own
// claims only. A field issue (n1–n3), an unknown condition (n3′), a sent result or extra or
// missing keys are a 400 that reaches no model, and nothing is written.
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
const body = (input: object = fa34.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "subsequentEvents", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...fa34.inputs, ...change });

/** The sample's claims: an adjusting event whose loss increases. */
const sampleClaims =
  "Claims allowed for this result: The condition existed at the reporting date, so this is an adjusting event and the reporting year's statements are adjusted. The settlement exceeds the provision, so the reporting year's loss increases by 200000.00.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "subsequentEvents")} ${sampleClaims}`,
  context: {
    scope: "subsequentEvents",
    teaching: true,
    language: "zh",
    input: fa34.inputs,
    result: subsequentEventsResult(fa34.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"'];

/** The whole outbound context: five keys, the shown inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: SubsequentEventsInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as { claims: Record<string, unknown> };
  expect(keys(result)).toEqual([
    "lossAdjustment",
    "taxExpenseReduction",
    "netProfitReduction",
    "surplusReserveReduction",
    "retainedEarningsReduction",
    "claims",
  ]);
  expect(keys(result.claims)).toEqual(["classification", "effect"]);
  for (const [key, values] of Object.entries(subsequentEventsClaimValues))
    expect(values).toContain(result.claims[key]);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: subsequentEvents sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么所得税费用调减 50,000？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["800,000.00", "损失调增 200,000.00", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), fa34.inputs, serialized);
  }, 60_000);

/** The sample and cases a–f: every claim value and all four reachable branches. */
const answered: [string, SubsequentEventsInput][] = [
  ["sample", fa34.inputs],
  ["a", cases.lossDecrease.inputs],
  ["b", cases.noChange.inputs],
  ["c", cases.nonAdjusting.inputs],
  ["d1", cases.halfUp.inputs],
  ["d2", cases.halfDown.inputs],
  ["d3", cases.belowHalf.inputs],
  ["e", cases.untaxed.inputs],
  ["f", cases.fullyTaxed.inputs],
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
      const { said: own, unsaid } = claimExpectations(subsequentEventsResult(input).claims);
      // The Copilot instruction lists the claims only; the T/N/R/U sentence is the demo's.
      const ownSaid = mode === "demo" ? own : own.slice(0, 2);
      for (const pattern of ownSaid) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

/** The page's text as sent: the 20-character boundary, padded text and the widest figures. */
const boundary = "00000000001000000.00";
const spellings: [string, SubsequentEventsInput][] = [
  ["the widest increase", cases.w1.inputs],
  ["the widest decrease, fully taxed", cases.w2.inputs],
  ["the widest reserve", cases.w3.inputs],
  ["the widest decrease", cases.w4.inputs],
  ["20 characters with leading zeros", withFa34({ settlement: boundary })],
  ["padded with spaces", withFa34({ settlement: `  ${boundary}  ` })],
  ["no places, leading zeros, -0", withFa34({ settlement: "01000000", recognisedProvision: "-0" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: subsequentEvents takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(subsequentEventsResult(input));
    }
  },
);

it("subsequentEvents rejects a sent result, n1–n3, n3′, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { reserveRate: _, ...noReserveRate } = fa34.inputs;
  const result = subsequentEventsResult(fa34.inputs);
  const bodies = [
    body(fa34.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ lossAdjustment: "200000.00" }),
    withSample({ status: "calculated" }),
    withSample({ conditionExisted: "maybe" }),
    withSample({ conditionExisted: true }),
    body(noReserveRate),
    withSample({ settlement: 1000000 }),
    withSample({ settlement: `0${boundary}` }),
    ...errors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
