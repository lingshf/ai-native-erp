import {
  type AccountingPolicyChangeInput,
  accountingPolicyChangeClaimValues,
  interpretInstruction,
} from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import {
  fa36Contrasts as cases,
  fa36FieldErrors as errors,
  fa36AccountingPolicyChange as fa36,
  withFa36,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { claimExpectations } from "../support/accounting-policy-change-claim-patterns.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import {
  accountingPolicyChangeResult,
  NEVER,
  NEVER_FOR,
} from "../support/demo-answer-cases-accounting-policy-change.ts";

// S73 `accountingPolicyChange` (FAMA-69, D1271) AC 4–6: only the six raw inputs are sent, by both
// the demo and the Copilot adapter; the server recomputes the result and sends only its whitelist
// (ten keys, the claims three, the first five null when prospective), never `status`. The sample
// and cases a–g (with b2, c2 and c3) are answered with their own claims only. A field issue
// (n1–n3), an unknown practicability, a sent result or extra or missing keys are a 400 that
// reaches no model, and nothing is written.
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
const body = (input: object = fa36.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "accountingPolicyChange", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...fa36.inputs, ...change });

/** The sample's claims: applied retrospectively, both effects increases. */
const sampleClaims =
  "Claims allowed for this result: The cumulative effect is practicable, so the change is applied retrospectively: opening retained earnings and comparatives are adjusted. The cumulative effect after tax is 900000.00, raising opening retained earnings: surplus reserve 90000.00, undistributed profit 810000.00. This year profit before tax rises by 200000.00, tax expense by 50000.00 and net profit by 150000.00.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "accountingPolicyChange")} ${sampleClaims}`,
  context: {
    scope: "accountingPolicyChange",
    teaching: true,
    language: "zh",
    input: fa36.inputs,
    result: accountingPolicyChangeResult(fa36.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"'];
/** T0, N0, T1, N1 and C: null when the change is applied prospectively. */
const earlier = [
  "earlierTaxEffect",
  "priorOpeningAdjustment",
  "priorTaxEffect",
  "priorNetProfitAdjustment",
  "cumulativeEffect",
];

/** The whole outbound context: five keys, the six inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: AccountingPolicyChangeInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as { claims: Record<string, unknown> };
  expect(keys(result)).toEqual([
    ...earlier,
    "surplusReserveAdjustment",
    "retainedEarningsAdjustment",
    "currentTaxEffect",
    "currentNetProfitEffect",
    "claims",
  ]);
  expect(keys(result.claims)).toEqual(["method", "cumulative", "current"]);
  for (const [key, values] of Object.entries(accountingPolicyChangeClaimValues))
    expect(values).toContain(result.claims[key]);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

it("accountingPolicyChange is the 89th interpret scope", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(89);
  expect(kinds).toContain("accountingPolicyChange");
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: accountingPolicyChange sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么累积影响数是 900,000？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["900,000.00", "累积影响数（税后）为 900,000.00", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), fa36.inputs, serialized);
  }, 60_000);

/** The sample and cases a–g with b2, c2 and c3: every claim value. */
const answered: [string, AccountingPolicyChangeInput][] = [
  ["sample", fa36.inputs],
  ["a", cases.cumulativeDecrease.inputs],
  ["b", cases.cumulativeNone.inputs],
  ["b2", cases.noDifference.inputs],
  ["c", cases.prospective.inputs],
  ["c2", cases.prospectiveDecrease.inputs],
  ["c3", cases.prospectiveNone.inputs],
  ["e", cases.untaxed.inputs],
  ["f", cases.fullyTaxed.inputs],
  ["g", cases.currentDecrease.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample and cases a–g, b2, c2 and c3 say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { claims } = accountingPolicyChangeResult(input);
      const { said: own, unsaid } = claimExpectations(claims);
      // The Copilot instruction lists the claims only; the tax effects sentence is the demo's.
      const ownSaid = mode === "demo" ? own : own.slice(0, 3);
      for (const pattern of ownSaid) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
      expect(said, name).not.toMatch(NEVER_FOR[claims.method]);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

it("c sends the first five figures as null and the reserve split as zero", async () => {
  const { target, adapter } = await start();
  const reply = await askInterpret(target, body(cases.prospective.inputs));
  expect(reply).toMatchObject({ status: "answer" });
  const result = sentContext(adapter.calls[0]).result as Record<string, unknown>;
  for (const key of earlier) expect(result[key], key).toBeNull();
  expect(result.surplusReserveAdjustment).toBe("0.00");
  expect(result.retainedEarningsAdjustment).toBe("0.00");
});

/** The page's text as sent: the 20-character boundary, padded text and the widest figures. */
const boundary = "00000000000700000.00";
const spellings: [string, AccountingPolicyChangeInput][] = [
  ["the widest increases", cases.w1.inputs],
  ["the widest decreases, all to the reserve", cases.w2.inputs],
  ["the widest differences, fully taxed", cases.w3.inputs],
  ["the widest cumulative decrease", cases.w4.inputs],
  ["20 characters with leading zeros", withFa36({ earlierDifference: boundary })],
  ["padded with spaces", withFa36({ earlierDifference: `  ${boundary}  ` })],
  [
    "no places, leading zeros, -0",
    withFa36({ earlierDifference: "0700000", priorDifference: "-0" }),
  ],
];
it.each(["demo", "copilot"] as const)(
  "%s: accountingPolicyChange takes every page spelling and sends the input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(accountingPolicyChangeResult(input));
    }
  },
);

it("accountingPolicyChange rejects a sent result, n1–n3 and every other shape", async () => {
  const { target, adapter } = await start();
  const { reserveRate: _, ...noReserveRate } = fa36.inputs;
  const result = accountingPolicyChangeResult(fa36.inputs);
  const bodies = [
    body(fa36.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ cumulativeEffect: "900000.00" }),
    withSample({ status: "calculated" }),
    withSample({ practicable: "maybe" }),
    withSample({ practicable: true }),
    body(noReserveRate),
    withSample({ earlierDifference: 700000 }),
    withSample({ earlierDifference: `0${boundary}` }),
    ...errors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
