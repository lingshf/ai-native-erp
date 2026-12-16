import {
  interpretInstruction,
  type ErrorCorrectionInput,
  errorCorrectionClaimValues,
} from "@erp/core/application";
import {
  fa35Contrasts as cases,
  fa35FieldErrors as errors,
  fa35ErrorCorrection as fa35,
  withFa35,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import {
  errorCorrectionResult,
  NEVER,
  NEVER_FOR,
} from "../support/demo-answer-cases-error-correction.ts";
import { claimExpectations } from "../support/error-correction-claim-patterns.ts";

// S72 `errorCorrection` (FAMA-67, D1263) AC 4–6: only the five shown raw inputs are sent, by both
// the demo and the Copilot adapter; the server recomputes the result and sends only its whitelist
// (six keys, the claims two), never `status`. The sample and cases a–f (with c2 and c3) are answered
// with their own claims only. A field issue (n1–n3), an unknown materiality (n3′), a sent result or extra or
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
const body = (input: object = fa35.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "errorCorrection", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...fa35.inputs, ...change });

/** The sample's claims: a material error that overstated the prior profit. */
const sampleClaims =
  "Claims allowed for this result: The prior-period error is material, so it is restated retrospectively: through the prior-year profit and loss adjustment, opening retained earnings and the comparative figures are restated. The correct expense exceeds the recorded expense by 500000.00, so the prior period's profit before tax was overstated by 500000.00.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "errorCorrection")} ${sampleClaims}`,
  context: {
    scope: "errorCorrection",
    teaching: true,
    language: "zh",
    input: fa35.inputs,
    result: errorCorrectionResult(fa35.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"'];

/** The whole outbound context: five keys, the shown inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: ErrorCorrectionInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as { claims: Record<string, unknown> };
  expect(keys(result)).toEqual([
    "expenseAdjustment",
    "taxExpenseReduction",
    "netProfitReduction",
    "surplusReserveReduction",
    "retainedEarningsReduction",
    "claims",
  ]);
  expect(keys(result.claims)).toEqual(["method", "effect"]);
  for (const [key, values] of Object.entries(errorCorrectionClaimValues))
    expect(values).toContain(result.claims[key]);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: errorCorrection sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么所得税费用调减 125,000？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["500,000.00", "前期利润多计 500,000.00", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), fa35.inputs, serialized);
  }, 60_000);

/** The sample and cases a–f with c2 and c3: every claim value and all six branches. */
const answered: [string, ErrorCorrectionInput][] = [
  ["sample", fa35.inputs],
  ["a", cases.profitUnderstated.inputs],
  ["b", cases.noDifference.inputs],
  ["c", cases.immaterial.inputs],
  ["c2", cases.immaterialUnderstated.inputs],
  ["c3", cases.immaterialNoDifference.inputs],
  ["d1", cases.halfUp.inputs],
  ["d2", cases.halfDown.inputs],
  ["d3", cases.belowHalf.inputs],
  ["e", cases.untaxed.inputs],
  ["f", cases.fullyTaxed.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample and cases a–f, c2 and c3 say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { claims } = errorCorrectionResult(input);
      const { said: own, unsaid } = claimExpectations(claims);
      // The Copilot instruction lists the claims only; the changes sentence is the demo's.
      const ownSaid = mode === "demo" ? own : own.slice(0, 2);
      for (const pattern of ownSaid) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
      expect(said, name).not.toMatch(NEVER_FOR[claims.method]);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

/** The page's text as sent: the 20-character boundary, padded text and the widest figures. */
const boundary = "00000000000500000.00";
const spellings: [string, ErrorCorrectionInput][] = [
  ["the widest increase", cases.w1.inputs],
  ["the widest decrease, fully taxed", cases.w2.inputs],
  ["the widest reserve", cases.w3.inputs],
  ["the widest decrease", cases.w4.inputs],
  ["20 characters with leading zeros", withFa35({ correctExpense: boundary })],
  ["padded with spaces", withFa35({ correctExpense: `  ${boundary}  ` })],
  ["no places, leading zeros, -0", withFa35({ correctExpense: "0500000", recordedExpense: "-0" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: errorCorrection takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(errorCorrectionResult(input));
    }
  },
);

it("errorCorrection rejects a sent result, n1–n3, n3′, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { reserveRate: _, ...noReserveRate } = fa35.inputs;
  const result = errorCorrectionResult(fa35.inputs);
  const bodies = [
    body(fa35.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ expenseAdjustment: "500000.00" }),
    withSample({ status: "calculated" }),
    withSample({ material: "maybe" }),
    withSample({ material: true }),
    body(noReserveRate),
    withSample({ correctExpense: 500000 }),
    withSample({ correctExpense: `0${boundary}` }),
    ...errors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
