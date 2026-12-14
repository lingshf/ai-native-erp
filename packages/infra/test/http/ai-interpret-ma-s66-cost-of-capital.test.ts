import {
  type CostOfCapitalInput,
  costOfCapitalClaimValues,
  interpretInstruction,
} from "@erp/core/application";
import {
  ma23Contrasts as cases,
  ma23FieldErrors as errors,
  ma23CostOfCapital as ma23,
  withMa23,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { claimExpectations } from "../support/cost-of-capital-claim-patterns.ts";
import { costOfCapitalResult, NEVER } from "../support/demo-answer-cases-cost-of-capital.ts";

// S66 `costOfCapital` (FAMA-56, D1195 ④) AC 4, 6 and 8: only the ten raw inputs are sent, by both
// the demo and the Copilot adapter; the server recomputes the result and sends only its eight-key
// whitelist (the figures and the two claims), never `status` or the equity weight. The sample and
// cases a, b and d are answered in full with their own claims only, and the Copilot instruction
// lists only the claims each case allows. A field issue, a wrong shape, a sent result or extra or
// missing keys are a 400 that reaches no model, and nothing is written. Every spelling the page
// accepts is accepted (rule 35).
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
const body = (input: object = ma23.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "costOfCapital", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...ma23.inputs, ...change });

/** The sample's claims: debt cheaper with a 0.60-point shield; the growth model 0.80 higher. */
const sampleClaims =
  "Claims allowed for this result: The after-tax cost of debt 4.50% (pre-tax 6.00% × (1 − 25.00%)) is below both estimates of the cost of equity. Interest is deductible before tax; on the unrounded debt weight the tax shield is 0.60 percentage points. The dividend growth model estimate 11.00% is above the CAPM's 10.20% by 0.80 percentage points; the WACCs are 8.40% and 7.92%.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "costOfCapital")} ${sampleClaims}`,
  context: {
    scope: "costOfCapital",
    teaching: true,
    language: "zh",
    input: ma23.inputs,
    result: costOfCapitalResult(ma23.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
const inputKeys = Object.keys(ma23.inputs);
const resultKeys = [
  ...["afterTaxDebt", "equityCapm", "equityDdm", "debtWeight", "waccCapm", "waccDdm"],
  ...["taxShield", "claims"],
];
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"equityWeight"', '"issues"', '"sample"'];

/** The whole outbound context: five keys, the ten inputs, the whitelist and two claim keys. */
function expectPrivate(context: Record<string, unknown>, input: object, serialized: string[]) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(inputKeys);
  const result = context.result as Record<string, unknown> & { claims: Record<string, unknown> };
  expect(keys(result)).toEqual(resultKeys);
  expect(keys(result.claims)).toEqual(["debt", "equityGap"]);
  for (const [key, values] of Object.entries(costOfCapitalClaimValues))
    expect(values).toContain(result.claims[key]);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: costOfCapital sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么两个 WACC 不同？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["7.92%", "8.40%", "4.50%", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma23.inputs, serialized);
  }, 60_000);

/** The sample and cases a, b and d: each claim combination the walkthrough reads aloud. */
const answered: [string, CostOfCapitalInput][] = [
  ["sample", ma23.inputs],
  ["a", cases.noDebt.inputs],
  ["b", cases.equalEstimates.inputs],
  ["d", cases.debtNotCheaper.inputs],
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
      const { said: own, unsaid } = claimExpectations(costOfCapitalResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
  },
);

const spellings: [string, CostOfCapitalInput][] = [
  ["the widest input", cases.widest.inputs],
  ["the widest with all debt", cases.widestDebt.inputs],
  ["no places and leading zeros", withMa23({ riskFree: "3", equityValue: "06000000" })],
  ["one place", withMa23({ beta: "1.2", taxRate: "25.0" })],
  ["Rm equal to Rf", cases.noPremium.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: costOfCapital takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(costOfCapitalResult(input));
    }
  },
);

it("costOfCapital rejects a sent result, field issues, a wrong shape, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { price: _, ...noPrice } = ma23.inputs;
  const result = costOfCapitalResult(ma23.inputs);
  const bodies = [
    body(ma23.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ equityWeight: "60.00" }),
    withSample({ status: "calculated" }),
    body(noPrice),
    withSample({ beta: 1.2 }),
    withSample({ debtValue: "1".repeat(21) }),
    withSample({ riskFree: null }),
    ...errors.map(({ change }) => body(withMa23(change))),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
