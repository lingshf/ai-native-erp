import {
  type EconomicValueAddedInput,
  economicValueAddedClaimValues,
  interpretInstruction,
} from "@erp/core/application";
import {
  ma24Contrasts as cases,
  ma24FieldErrors as errors,
  ma24EconomicValueAdded as ma24,
  withMa24,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { claimExpectations } from "../support/economic-value-added-claim-patterns.ts";
import {
  economicValueAddedResult,
  NEVER,
} from "../support/demo-answer-cases-economic-value-added.ts";

// S67 `economicValueAdded` (FAMA-57, D1213 ④) AC 4, 6 and 8: only the eight raw inputs are sent,
// by both the demo and the Copilot adapter; the server recomputes the result and sends only its
// seven-key whitelist (the figures and the two claims), never `status` or the issues. The sample
// and cases a, b and d are answered in full with their own claims only, and the Copilot
// instruction lists only the claims each case allows. A field issue (the 21-character text
// included), a wrong shape, a sent result or extra or missing keys are a 400 that reaches no
// model, and nothing is written. Every spelling the page accepts is accepted (rule 35).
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
const body = (input: object = ma24.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "economicValueAdded", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...ma24.inputs, ...change });

/** The sample's claims: value created, net profit positive, ROIC shown only. */
const sampleClaims =
  "Claims allowed for this result: Economic value added is 7550000.00: NOPAT 12500000.00 exceeds the capital charge 4950000.00, so value was created. Net profit 8000000.00 is positive. Return on invested capital is 13.89%, for comparison only.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "economicValueAdded")} ${sampleClaims}`,
  context: {
    scope: "economicValueAdded",
    teaching: true,
    language: "zh",
    input: ma24.inputs,
    result: economicValueAddedResult(ma24.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
const inputKeys = Object.keys(ma24.inputs);
const resultKeys = [...["adjustment", "nopat", "capital", "charge", "eva", "roic", "claims"]];
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"'];

/** The whole outbound context: five keys, the eight inputs, the whitelist and two claim keys. */
function expectPrivate(context: Record<string, unknown>, input: object, serialized: string[]) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(inputKeys);
  const result = context.result as Record<string, unknown> & { claims: Record<string, unknown> };
  expect(keys(result)).toEqual(resultKeys);
  expect(keys(result.claims)).toEqual(["value", "profit"]);
  for (const [key, values] of Object.entries(economicValueAddedClaimValues))
    expect(values).toContain(result.claims[key]);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: economicValueAdded sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "经济增加值为什么为正？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["7,550,000.00", "12,500,000.00", "4,950,000.00", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma24.inputs, serialized);
  }, 60_000);

/** The sample and cases a, b and d: each claim combination the walkthrough reads aloud. */
const answered: [string, EconomicValueAddedInput][] = [
  ["sample", ma24.inputs],
  ["a", cases.profitWithoutValue.inputs],
  ["b", cases.breakEven.inputs],
  ["d", cases.valueWithoutProfit.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample and cases a, b, d say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(economicValueAddedResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
  },
);

/** The page's text as sent: the 20-character boundary, padded text and the widest figures. */
const boundary = "00000099999999999.99";
const spellings: [string, EconomicValueAddedInput][] = [
  ["the widest negative EVA", cases.widestNegative.inputs],
  ["the widest positive, ROIC beyond the display range", cases.widestPositive.inputs],
  ["20 characters with leading zeros", withMa24({ netProfit: boundary })],
  ["padded with spaces", withMa24({ netProfit: `  ${boundary}  ` })],
  ["no places and one place", withMa24({ interest: "2000000", taxRate: "25.0" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: economicValueAdded takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(economicValueAddedResult(input));
    }
  },
);

it("economicValueAdded rejects a sent result, field issues, a wrong shape, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { costRate: _, ...noRate } = ma24.inputs;
  const result = economicValueAddedResult(ma24.inputs);
  const bodies = [
    body(ma24.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ roic: "13.89" }),
    withSample({ status: "calculated" }),
    body(noRate),
    withSample({ taxRate: 25 }),
    withSample({ netProfit: `0${boundary}` }),
    withSample({ equity: null }),
    ...errors.map(({ change }) => body(withMa24(change))),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
