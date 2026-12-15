import {
  type CreditPolicyInput,
  creditPolicyClaimValues,
  creditPolicyItems,
  interpretInstruction,
} from "@erp/core/application";
import {
  ma25Contrasts as cases,
  ma25FieldErrors as errors,
  ma25CreditPolicy as ma25,
  withMa25,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { claimExpectations } from "../support/credit-policy-claim-patterns.ts";
import { creditPolicyResult, NEVER } from "../support/demo-answer-cases-credit-policy.ts";

// S70 `creditPolicy` (FAMA-60, D1232 ④) AC 4, 6 and 8: only the two rates and each plan's six raw
// inputs are sent, by both the demo and the Copilot adapter; the server recomputes the result and
// sends only its whitelist (three six-item columns and the decision), never `status` or the
// issues. The sample and cases a, b and v100 are answered with their own decision only, and the
// Copilot instruction lists only that decision. A field issue, a wrong shape, a sent result or
// extra or missing keys are a 400 that reaches no model, and nothing is written. Every spelling
// the page accepts is accepted (rule 35).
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
const body = (input: object = ma25.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "creditPolicy", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...ma25.inputs, ...change });
const withCurrent = (change: Record<string, unknown>) =>
  withSample({ current: { ...ma25.inputs.current, ...change } });

const sampleClaims =
  "Claims allowed for this result: The proposed plan's pre-tax profit is 1664000.00 more than the current plan's; adopt the proposed credit policy.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "creditPolicy")} ${sampleClaims}`,
  context: {
    scope: "creditPolicy",
    teaching: true,
    language: "zh",
    input: ma25.inputs,
    result: creditPolicyResult(ma25.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
const planKeys = Object.keys(ma25.inputs.current);
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"'];

/** The whole outbound context: five keys, the raw inputs, three columns and the decision. */
function expectPrivate(context: Record<string, unknown>, input: object, serialized: string[]) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  const sentInput = context.input as Record<string, unknown>;
  expect(keys(sentInput)).toEqual(Object.keys(ma25.inputs));
  for (const plan of ["current", "proposed"]) expect(keys(sentInput[plan])).toEqual(planKeys);
  const result = context.result as Record<string, unknown> & { claims: { decision: string } };
  expect(keys(result)).toEqual(["current", "proposed", "delta", "claims"]);
  for (const column of ["current", "proposed", "delta"])
    expect(keys(result[column])).toEqual([...creditPolicyItems]);
  expect(keys(result.claims)).toEqual(["decision"]);
  expect(creditPolicyClaimValues.decision).toContain(result.claims.decision);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: creditPolicy sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么应采用拟改的信用政策？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["1,664,000.00", "8,776,000.00", "10,440,000.00", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma25.inputs, serialized);
  }, 60_000);

/** The sample and cases a, b and v100: each decision the walkthrough reads aloud. */
const answered: [string, CreditPolicyInput][] = [
  ["sample", ma25.inputs],
  ["a", cases.equal.inputs],
  ["b", cases.oneCentWorse.inputs],
  ["v100", cases.noMargin.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample and cases a, b, v100 say only their own decision",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(creditPolicyResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
  },
);

/** The page's text as sent: the 20-character boundary, padded text and the widest figures. */
const boundary = "000000000024000000.0";
const spellings: [string, CreditPolicyInput][] = [
  ["the widest positive difference", cases.widestAdopt.inputs],
  ["the widest negative difference", cases.widestKeep.inputs],
  ["20 characters with leading zeros", withMa25({ current: { sales: boundary } })],
  ["padded with spaces", withMa25({ current: { sales: `  ${boundary}  ` } })],
  ["no places and one place", withMa25({ variableCostRate: "60", capitalCostRate: "12.5" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: creditPolicy takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(creditPolicyResult(input));
    }
  },
);

it("creditPolicy rejects a sent result, field issues, a wrong shape, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { capitalCostRate: _, ...noRate } = ma25.inputs;
  const { collectionCost: __, ...noCost } = ma25.inputs.current;
  const result = creditPolicyResult(ma25.inputs);
  const bodies = [
    body(ma25.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ status: "calculated" }),
    body(noRate),
    withSample({ current: noCost }),
    withCurrent({ delta: "0" }),
    withSample({ variableCostRate: 60 }),
    withSample({ proposed: null }),
    withCurrent({ sales: `0${boundary}` }),
    ...errors
      .filter(({ issues }) => issues.length > 0)
      .map(({ change }) => body(withMa25(change))),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
