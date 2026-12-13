import { interpretInstruction, investmentPropertyClaimValues } from "@erp/core/application";
import {
  fa27Contrasts as cases,
  fa27FieldErrors as errors,
  fa27InvestmentProperty as fa27,
  type InvestmentPropertySampleInputs,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import {
  investmentPropertyResult,
  NEVER,
} from "../support/demo-answer-cases-investment-property.ts";
import { claimCases, claimExpectations } from "../support/investment-property-claim-patterns.ts";

// S65 `investmentProperty` (FAMA-54, D1183 ④) AC 4–6: only the raw input is sent, by both the
// demo and the Copilot adapter; the server recomputes the result and sends only its whitelist (m,
// the totals, both year-end carrying amounts, the claims), never `status` or the schedule. The
// Copilot instruction lists only the claims this result allows. A field issue,
// `years_exceed_life`, a wrong shape, a sent result or extra or missing keys are a 400 that
// reaches no model, and nothing is written. Every input the page accepts is accepted (rule 35).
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
async function stop() {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
}
const body = (input: object = fa27.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "investmentProperty", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Partial<Record<keyof InvestmentPropertySampleInputs, unknown>>) =>
  body({ ...fa27.inputs, ...change });

/** The sample's claims: the fair value model 2,700,000.00 ahead by year 3, one fall in year 2. */
const sampleClaims =
  "Claims allowed for this result: By the end of year 3, the fair value model has put 2700000.00 more into profit or loss than the cost model: exactly fair value 11200000.00 less cost-model carrying amount 8500000.00. Under the fair value model the fair value falls in 1 year from year 2, each fall hitting that year's profit or loss; the cost model only depreciates.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "investmentProperty")} ${sampleClaims}`,
  context: {
    scope: "investmentProperty",
    teaching: true,
    language: "zh",
    input: fa27.inputs,
    result: investmentPropertyResult(fa27.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"schedule"', '"year"', '"fairValueChanges"', '"exact"'];

/** The whole outbound context: five keys, the input as sent, the whitelist and four claim keys. */
function expectPrivate(context: Record<string, unknown>, input: object, serialized: string[]) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  const result = context.result as Record<string, unknown> & { claims: Record<string, unknown> };
  expect(keys(result)).toEqual(["years", "totals", "end", "claims"]);
  expect(keys(result.totals)).toEqual(["costDepreciation", "fairValueChange", "difference"]);
  expect(keys(result.end)).toEqual(["costCarrying", "fairValue"]);
  expect(keys(result.claims)).toEqual(["cumulative", "fvLoss", "firstLossYear", "lossYears"]);
  for (const [key, values] of Object.entries(investmentPropertyClaimValues))
    expect(values).toContain(result.claims[key]);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: investmentProperty sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么公允价值模式累计多 2700000.00 元？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["8500000.00", "11200000.00", "2700000.00", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), fa27.inputs, serialized);
  }, 60_000);

it.each<[string, InvestmentPropertySampleInputs]>([
  ["ten swinging years", cases.swings.inputs],
  ["the widest input", cases.widest.inputs],
  ["two cents", cases.tiny.inputs],
  ["a leading zero and one place", { ...fa27.inputs, cost: "010000000", fairValues: ["1.5"] }],
])("investmentProperty with %s sends the input as entered and the whitelist", async (_, input) => {
  for (const mode of ["demo", "copilot"] as const) {
    const { target, adapter } = await start(mode);
    await askInterpret(target, body(input));
    const context = sentContext(adapter.calls[0]);
    const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
    expectPrivate(context, input, [JSON.stringify(context), ...sent]);
    expect(JSON.stringify(context.result)).toBe(JSON.stringify(investmentPropertyResult(input)));
    await stop();
  }
});

/** The part of the instruction that varies with the result; the fixed part names the forbidden claims. */
const allowedPart = (instruction: string) =>
  instruction.slice(instruction.indexOf("Claims allowed for this result:"));
it.each(claimCases)(
  "investmentProperty %s: the Copilot instruction lists only the allowed claims",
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

it("investmentProperty rejects a sent result, field issues, a wrong shape, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { life: _, ...noLife } = fa27.inputs;
  const result = investmentPropertyResult(fa27.inputs);
  const bodies = [
    body(fa27.inputs, { result }),
    withSample({ result }),
    withSample({ years: 3 }),
    body(noLife),
    withSample({ life: 10 }),
    withSample({ cost: "1".repeat(21) }),
    withSample({ fairValues: [] }),
    withSample({ fairValues: Array.from({ length: 11 }, () => "1.00") }),
    withSample({ life: "2" }),
    ...Object.values(errors).map((input) => body(input)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
