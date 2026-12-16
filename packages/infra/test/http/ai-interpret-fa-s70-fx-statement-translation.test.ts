import {
  type FxStatementTranslationInput,
  fxStatementTranslationClaimValues,
  interpretInstruction,
} from "@erp/core/application";
import {
  fa32Contrasts as cases,
  fa32FieldErrors as errors,
  fa32FxStatementTranslation as fa32,
  withFa32,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import {
  fxStatementTranslationResult,
  NEVER,
} from "../support/demo-answer-cases-fx-statement-translation.ts";
import { claimExpectations } from "../support/fx-statement-translation-claim-patterns.ts";

// S70 `fxStatementTranslation` (FAMA-63, D1251) AC 4, 6 and 8: only the shown raw inputs are
// sent, by both the demo and the Copilot adapter; the server recomputes the result and sends only
// its whitelist (eight keys, the claims one), never `status`, the equity total or the foreign
// comparison. The sample and cases a, b, c, d and q1 are answered in full with their own claim
// only. A field issue, a sent result or extra or missing keys are a 400, and nothing is written.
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
const body = (input: object = fa32.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "fxStatementTranslation", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...fa32.inputs, ...change });

/** The sample's claims: the net profit, the gain and the closing balance. */
const sampleClaims =
  "Claims allowed for this result: Say the net profit 150000.00. This year's translation difference is 165000.00, credited to other comprehensive income. The closing translation difference in other comprehensive income is 317500.00; the statement balances.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "fxStatementTranslation")} ${sampleClaims}`,
  context: {
    scope: "fxStatementTranslation",
    teaching: true,
    language: "zh",
    input: fa32.inputs,
    result: fxStatementTranslationResult(fa32.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"equity"', '"foreign', '"sample"'];

/** The whole outbound context: five keys, the shown inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: FxStatementTranslationInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as { claims: Record<string, unknown> };
  expect(keys(result)).toEqual([
    "assets",
    "liabilities",
    "paidInCapital",
    "netProfit",
    "closingRetainedEarnings",
    "closingTranslationDifference",
    "translationDifference",
    "claims",
  ]);
  expect(keys(result.claims)).toEqual(["differenceSign"]);
  expect(fxStatementTranslationClaimValues.differenceSign).toContain(result.claims.differenceSign);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: fxStatementTranslation sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "折算差额为什么是 165,000？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["14,200,000.00", "165,000.00", "317,500.00", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), fa32.inputs, serialized);
  }, 60_000);

/** The sample and cases a, b, c, d and q1: every claim value, a loss, negative net assets. */
const answered: [string, FxStatementTranslationInput][] = [
  ["sample", fa32.inputs],
  ["a", cases.lowerClosingRate.inputs],
  ["b", cases.noDifference.inputs],
  ["c", cases.netLoss.inputs],
  ["d", cases.negativeNetAssets.inputs],
  ["q1", cases.roundingLoss.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample and cases a, b, c, d, q1 say only their own claim",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(fxStatementTranslationResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

/** The page's text as sent: the 20-character boundary, padded text and the widest figures. */
const boundary = "00000000001000000.00";
const spellings: [string, FxStatementTranslationInput][] = [
  ["the widest gain", cases.widestGain.inputs],
  ["the widest loss", cases.widestLoss.inputs],
  ["20 characters with leading zeros", withFa32({ paidInCapital: boundary })],
  ["padded with spaces", withFa32({ paidInCapital: `  ${boundary}  ` })],
  ["no places, leading zeros", withFa32({ totalAssets: "02000000", closingRate: "07.1" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: fxStatementTranslation takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(fxStatementTranslationResult(input));
    }
  },
);

it("fxStatementTranslation rejects a sent result, field issues n1–n3, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { averageRate: _, ...noAverageRate } = fa32.inputs;
  const result = fxStatementTranslationResult(fa32.inputs);
  const bodies = [
    body(fa32.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ equity: "8520000.00" }),
    withSample({ status: "calculated" }),
    body(noAverageRate),
    withSample({ totalAssets: 2000000 }),
    withSample({ paidInCapital: `0${boundary}` }),
    ...errors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
