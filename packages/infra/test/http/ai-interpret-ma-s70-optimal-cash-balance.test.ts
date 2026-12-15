import {
  interpretInstruction,
  type OptimalCashBalanceInput,
  optimalCashBalanceClaimValues,
  optimalCashBalanceItems,
} from "@erp/core/application";
import {
  ma26Contrasts as cases,
  ma26FieldErrors as errors,
  ma26OptimalCashBalance as ma26,
  withMa26,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import {
  NEVER,
  optimalCashBalanceResult,
} from "../support/demo-answer-cases-optimal-cash-balance.ts";
import { claimExpectations } from "../support/optimal-cash-balance-claim-patterns.ts";

// S70 `optimalCashBalance` (FAMA-61, D1233 ②④) AC 4–6: only the four raw inputs are sent, by
// both the demo and the Copilot adapter; the server recomputes the result and sends only its
// whitelist (two five-item columns, Δ and the position), never `status` or the issues. The sample
// and cases o, b and b1 are answered with their own position only, and the Copilot instruction
// lists only that position. A field issue, a wrong shape, a sent result or extra or missing keys
// are a 400 that reaches no model, and nothing is written. Every spelling the page accepts is
// accepted (rule 35).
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
const body = (input: object = ma26.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "optimalCashBalance", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...ma26.inputs, ...change });

const sampleClaims =
  "Claims allowed for this result: The current cash balance 100000.00 is above the optimal cash balance 60000.00. Total cost at the current balance less total cost at the optimal balance is 480.00.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "optimalCashBalance")} ${sampleClaims}`,
  context: {
    scope: "optimalCashBalance",
    teaching: true,
    language: "zh",
    input: ma26.inputs,
    result: optimalCashBalanceResult(ma26.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"'];

/** The whole outbound context: five keys, the four raw inputs, two columns, Δ and the position. */
function expectPrivate(context: Record<string, unknown>, input: object, serialized: string[]) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(ma26.inputs));
  const result = context.result as Record<string, unknown> & { claims: { position: string } };
  expect(keys(result)).toEqual(["optimal", "current", "delta", "claims"]);
  for (const column of ["optimal", "current"])
    expect(keys(result[column])).toEqual([...optimalCashBalanceItems]);
  expect(keys(result.claims)).toEqual(["position"]);
  expect(optimalCashBalanceClaimValues.position).toContain(result.claims.position);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: optimalCashBalance sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "现行现金持有量合适吗？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["60,000.00", "3,600.00", "4,080.00", "480.00", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma26.inputs, serialized);
  }, 60_000);

/** The sample and cases o, b and b1: each position the walkthrough and AC 5 read aloud. */
const answered: [string, OptimalCashBalanceInput][] = [
  ["sample", ma26.inputs],
  ["o", cases.optimal.inputs],
  ["b", cases.below.inputs],
  ["b1", cases.centBelow.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample and cases o, b, b1 say only their own position",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(optimalCashBalanceResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
  },
);

/** The page's text as sent: the 20-character boundary, padded text and the widest figures. */
const boundary = "00000000000360000.00";
const spellings: [string, OptimalCashBalanceInput][] = [
  ["the widest Δ", cases.widestDelta.inputs],
  ["the widest costs", cases.widestCosts.inputs],
  ["20 characters with leading zeros", withMa26({ cashRequirement: boundary })],
  ["padded with spaces", withMa26({ cashRequirement: `  ${boundary}  ` })],
  ["no places and one place", withMa26({ opportunityRate: "6", conversionCost: "300.5" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: optimalCashBalance takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(optimalCashBalanceResult(input));
    }
  },
);

it("optimalCashBalance rejects a sent result, field issues, a wrong shape, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { currentBalance: _, ...noBalance } = ma26.inputs;
  const result = optimalCashBalanceResult(ma26.inputs);
  const bodies = [
    body(ma26.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ status: "calculated" }),
    withSample({ delta: "0" }),
    body(noBalance),
    withSample({ opportunityRate: 6 }),
    withSample({ cashRequirement: null }),
    withSample({ cashRequirement: `0${boundary}` }),
    ...errors.filter(({ issues }) => issues.length > 0).map(({ change }) => body(withMa26(change))),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
