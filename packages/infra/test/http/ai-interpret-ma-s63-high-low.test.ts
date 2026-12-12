import { highLowClaimValues, interpretInstruction } from "@erp/core/application";
import {
  type HighLowSampleInputs,
  ma21Contrasts as cases,
  ma21FieldErrors,
  ma21HighLow as ma21,
  ma21Tie,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { highLowResult, NEVER } from "../support/demo-answer-cases-high-low.ts";
import { claimCases, claimExpectations } from "../support/high-low-claim-patterns.ts";

// S63 `highLow` (FAMA-51, D1166 ④) AC 4 and 5: only the raw input is sent, by both the demo and
// the Copilot adapter; the server recomputes the result and sends only its whitelist, never
// `status` or the exact facts. The Copilot instruction lists only the claims this result allows.
// A field issue, a tie, a wrong shape, a sent result, extra keys or a row count outside 2–12 are
// a 400 that reaches no model, and nothing is written.
let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
let tracking: { stop(): void } | undefined;
afterEach(async () => {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
});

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
const body = (input: object = ma21.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "highLow", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Partial<Record<keyof HighLowSampleInputs, unknown>>) =>
  body({ ...ma21.inputs, ...change });

/** The sample's claims: the same extremes, b and a positive, the forecast within the range. */
const sampleClaims =
  "Claims allowed for this result: The periods of highest and lowest activity are also those of highest and lowest cost. Each extra unit of activity adds 2.1000 to cost. The fixed part is 6300.00. The forecast activity is within the observed range [3000, 7000].";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "highLow")} ${sampleClaims}`,
  context: {
    scope: "highLow",
    teaching: true,
    language: "zh",
    input: ma21.inputs,
    result: highLowResult(ma21.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
const whitelist = ["high", "low", "variableRate", "fixedCost", "forecastCost", "claims"];
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', "exact", '"numerator"', '"denominator"', '"costs"'];

/** The whole outbound context: five keys, the input as sent, the whitelist and four claim values. */
function expectPrivate(context: Record<string, unknown>, input: object, serialized: string[]) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  const result = context.result as { claims: Record<string, string> };
  expect(keys(result)).toEqual(whitelist);
  expect(keys(result.claims)).toEqual(keys(highLowClaimValues));
  for (const [key, value] of Object.entries(result.claims))
    expect(highLowClaimValues[key as keyof typeof highLowClaimValues]).toContain(value);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: highLow sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么固定成本是 6300.00 元？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["2.1000", "6300.00", "19950.00", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma21.inputs, serialized);
  }, 60_000);

it.each<[string, HighLowSampleInputs]>([
  ["no forecast", cases.notEntered.inputs],
  ["two periods", cases.tinyPositiveFixed.inputs],
  ["the widest result", cases.widestNegative.inputs],
])("highLow with %s sends the input as entered and the whitelist", async (_, input) => {
  for (const mode of ["demo", "copilot"] as const) {
    const { target, adapter } = await start(mode);
    await askInterpret(target, body(input));
    const context = sentContext(adapter.calls[0]);
    const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
    expectPrivate(context, input, [JSON.stringify(context), ...sent]);
    expect(JSON.stringify(context.result)).toBe(JSON.stringify(highLowResult(input)));
    await fixture?.close();
    tracking?.stop();
    fixture = tracking = undefined;
  }
});

/** The part of the instruction that varies with the result; the fixed part names the forbidden claims. */
const allowedPart = (instruction: string) =>
  instruction.slice(instruction.indexOf("Claims allowed for this result:"));
it.each(claimCases)(
  "highLow %s: the Copilot instruction lists only the allowed claims",
  async (_name, input, claims) => {
    const { target, adapter } = await start("copilot");
    await askInterpret(target, body(input));
    const allowed = allowedPart(adapter.sent().instruction);
    const { said, unsaid } = claimExpectations(claims);
    for (const pattern of said) expect(allowed).toMatch(pattern);
    for (const pattern of unsaid) expect(allowed).not.toMatch(pattern);
    expect(allowed).not.toMatch(NEVER);
  },
);

it("highLow rejects a sent result, field issues, a tie, a wrong shape, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { forecast: _, ...noForecast } = ma21.inputs;
  const result = highLowResult(ma21.inputs);
  const row = ma21.inputs.rows[0];
  const bodies = [
    body(ma21.inputs, { result }),
    withSample({ result }),
    withSample({ exact: {} }),
    body(noForecast),
    withSample({ forecast: 6500 }),
    withSample({ rows: [row] }),
    withSample({ rows: Array.from({ length: 13 }, (_, at) => ({ ...row, activity: `${at}` })) }),
    withSample({ rows: [{ ...row, name: "x" }, ma21.inputs.rows[1]] }),
    body(ma21FieldErrors),
    body(ma21Tie),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
