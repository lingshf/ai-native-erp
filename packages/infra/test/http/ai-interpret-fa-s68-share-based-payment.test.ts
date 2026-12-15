import {
  interpretInstruction,
  type ShareBasedPaymentInput,
  shareBasedPaymentClaimValues,
} from "@erp/core/application";
import {
  fa29Contrasts as cases,
  fa29FieldErrors as errors,
  fa29ShareBasedPayment as fa29,
  withFa29,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import {
  NEVER,
  shareBasedPaymentResult,
} from "../support/demo-answer-cases-share-based-payment.ts";
import { claimExpectations } from "../support/share-based-payment-claim-patterns.ts";

// S68 `shareBasedPayment` (FAMA-58, D1217) AC 4, 6 and 8: only the nine raw inputs are sent, by
// both the demo and the Copilot adapter; the server recomputes the result and sends only its
// whitelist (five keys; each year four, the exercise six, the claims two), never `status` or the
// issues. The sample and cases a, c and i are answered in full with their own claims only. A
// field issue (the 21-character text included), a wrong shape or array length, a sent result or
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
const body = (input: object = fa29.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "shareBasedPayment", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...fa29.inputs, ...change });

/** The sample's claims: no negative year, all 126 vested persons exercised. */
const sampleClaims =
  "Claims allowed for this result: No year's expense is negative; the cumulative cost is 302400.00. All 126 vested persons exercised; the whole 302400.00 of capital reserve (other) is transferred out.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "shareBasedPayment")} ${sampleClaims}`,
  context: {
    scope: "shareBasedPayment",
    teaching: true,
    language: "zh",
    input: fa29.inputs,
    result: shareBasedPaymentResult(fa29.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
const inputKeys = Object.keys(fa29.inputs);
const resultKeys = ["years", "vested", "totalExpense", "exercise", "claims"];
const yearKeys = ["year", "vesting", "cumulative", "expense"];
const exerciseKeys = ["shares", "cash", "transfer", "shareCapital", "premium", "remaining"];
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"'];

type SentResult = {
  years: unknown[];
  exercise: unknown;
  claims: Record<string, unknown>;
};

/** The whole outbound context: five keys, the nine inputs and every level of the whitelist. */
function expectPrivate(context: Record<string, unknown>, input: object, serialized: string[]) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(inputKeys);
  const result = context.result as SentResult;
  expect(keys(result)).toEqual(resultKeys);
  for (const year of result.years) expect(keys(year)).toEqual(yearKeys);
  if (result.exercise !== null) expect(keys(result.exercise)).toEqual(exerciseKeys);
  expect(keys(result.claims)).toEqual(["reversal", "exercise"]);
  for (const [key, values] of Object.entries(shareBasedPaymentClaimValues))
    expect(values).toContain(result.claims[key]);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: shareBasedPayment sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "第 3 年的费用为什么比第 2 年少？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["97,600.00", "302,400.00", "378,000.00", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), fa29.inputs, serialized);
  }, 60_000);

/** The sample and cases a, c and i: each claim combination the walkthrough reads aloud. */
const answered: [string, ShareBasedPaymentInput][] = [
  ["sample", fa29.inputs],
  ["a", cases.leaversRise.inputs],
  ["c", cases.partialExercise.inputs],
  ["i", cases.allLeft.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample and cases a, c, i say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(shareBasedPaymentResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
  },
);

/** The page's text as sent: the 20-character boundary, padded text and the widest figures. */
const boundary = "00000000000099999.99";
const spellings: [string, ShareBasedPaymentInput][] = [
  ["the widest positive", cases.widestPositive.inputs],
  ["the widest negative", cases.widestNegative.inputs],
  ["four reversal years", cases.fourReversals.inputs],
  ["20 characters with leading zeros", withFa29({ fairValue: boundary })],
  ["padded with spaces", withFa29({ fairValue: `  ${boundary}  ` })],
  ["no places, one place, leading zeros", withFa29({ fairValue: "12", parValue: "1.0" })],
  ["a zero-padded count", withFa29({ grantees: "0150" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: shareBasedPayment takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(shareBasedPaymentResult(input));
    }
  },
);

/** Case a (a reversal year, all vested persons exercised): the D1219 order the SDK is sent. */
const d1219Order = [
  "adding the expense only when it is not negative",
  "the reversal claim listed at the end of this instruction, as one sentence",
  "that the expenses sum to the total cost for the persons who vested, with no amounts",
  "the exercise entry without the transfer-out line",
  "then the exercise claim; then the principles",
  "Claims allowed for this result: Year 2: a lower vesting estimate cut the cumulative cost",
  "All 55 vested persons exercised",
];
it("copilot: case a is told the D1219 order, not every year's expense or the transfer line", async () => {
  const { target, adapter } = await start("copilot");
  expect(await askInterpret(target, body(cases.leaversRise.inputs))).toMatchObject({
    status: "answer",
  });
  const sent = "sent" in adapter ? (adapter.sent()?.instruction ?? "") : "";
  const at = d1219Order.map((phrase) => sent.indexOf(phrase));
  expect(at, "every D1219 step, in order").toEqual([...at].sort((a, b) => a - b));
  expect(at).not.toContain(-1);
  expect(sent).not.toMatch(/each year's vesting count, cumulative cost and expense/);
  expect(sent).not.toMatch(/the claims listed at the end of this instruction, that the expenses/);
});

it("shareBasedPayment rejects a sent result, field issues, a wrong shape, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { parValue: _, ...noPar } = fa29.inputs;
  const result = shareBasedPaymentResult(fa29.inputs);
  const bodies = [
    body(fa29.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ totalExpense: "302400.00" }),
    withSample({ status: "calculated" }),
    body(noPar),
    withSample({ grantees: 150 }),
    withSample({ fairValue: `0${boundary}` }),
    withSample({ left: ["10", "18"] }),
    withSample({ expected: ["25", "22", "20"] }),
    withSample({ left: "10,18,24" }),
    withSample({ exercisePrice: null }),
    ...errors.map(({ change }) => body(withFa29(change))),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
