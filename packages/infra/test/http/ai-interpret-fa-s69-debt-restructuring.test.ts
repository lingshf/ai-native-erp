import {
  type DebtRestructuringInput,
  debtRestructuringClaimValues,
  interpretInstruction,
} from "@erp/core/application";
import {
  fa30Contrasts as cases,
  fa30FieldErrors as errors,
  fa30DebtRestructuring as fa30,
  fa30Equity,
  withFa30,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { claimExpectations } from "../support/debt-restructuring-claim-patterns.ts";
import { debtRestructuringResult, NEVER } from "../support/demo-answer-cases-debt-restructuring.ts";

// S69 `debtRestructuring` (FAMA-59, D1225) AC 4, 6 and 8: only the chosen method's raw inputs are
// sent, by both the demo and the Copilot adapter; the server recomputes the result and sends only
// its whitelist (four keys; the creditor three, the debtor one or four, the claims two), never
// `status` or the entries. The sample and cases a, b, e and f are answered in full with their own
// claims only. A field issue (the 21-character text included), the other method's keys, a sent
// result or extra or missing keys are a 400 that reaches no model, and nothing is written. Every
// spelling the page accepts is accepted (rule 35).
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
const body = (input: object = fa30.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "debtRestructuring", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...fa30.inputs, ...change });

/** The sample's claims: the creditor's loss, the debtor's gain in other income. */
const sampleClaims =
  "Claims allowed for this result: The claim's fair value is below its carrying amount; the 40000.00 difference is debited to investment income. The 300000.00 difference between the debt's carrying amount and the inventory's carrying amount is credited to other income (debt restructuring gains).";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "debtRestructuring")} ${sampleClaims}`,
  context: {
    scope: "debtRestructuring",
    teaching: true,
    language: "zh",
    input: fa30.inputs,
    result: debtRestructuringResult(fa30.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
const debtorKeys = { asset: ["gain"], equity: ["fairValue", "shareCapital", "premium", "gain"] };
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"entries"', '"sample"'];

type SentResult = { debtor: unknown; claims: Record<string, unknown> };

/** The whole outbound context: five keys, the method's inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: DebtRestructuringInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as SentResult & Record<string, unknown>;
  expect(keys(result)).toEqual(["method", "creditor", "debtor", "claims"]);
  expect(keys(result.creditor)).toEqual(["carrying", "cost", "gain"]);
  expect(keys(result.debtor)).toEqual(debtorKeys[input.method]);
  expect(keys(result.claims)).toEqual(["creditor", "debtor"]);
  for (const [key, values] of Object.entries(debtRestructuringClaimValues))
    expect(values).toContain(result.claims[key]);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: debtRestructuring sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "债权人为什么确认损失，而债务人确认收益？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["870,000.00", "40,000.00", "300,000.00", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), fa30.inputs, serialized);
  }, 60_000);

/** The sample and cases a, b, e and f: each side's claims the walkthrough reads aloud. */
const answered: [string, DebtRestructuringInput][] = [
  ["sample", fa30.inputs],
  ["a", cases.equity.inputs],
  ["b", cases.creditorGain.inputs],
  ["e", cases.debtorLoss.inputs],
  ["f", cases.equityLoss.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample and cases a, b, e, f say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(debtRestructuringResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
  },
);

/** The page's text as sent: the 20-character boundary, padded text and the widest figures. */
const boundary = "00000000000860000.00";
const spellings: [string, DebtRestructuringInput][] = [
  ["the widest equity", cases.widestEquity.inputs],
  ["the widest asset", cases.widestAsset.inputs],
  ["20 characters with leading zeros", withFa30({ fairValue: boundary })],
  ["padded with spaces", withFa30({ fairValue: `  ${boundary}  ` })],
  ["no places, leading zeros", withFa30({ balance: "01000000", fairValue: "860000" })],
  ["a zero-padded share count", fa30Equity({ shares: "0200000", parValue: "1" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: debtRestructuring takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(debtRestructuringResult(input));
    }
  },
);

it("debtRestructuring rejects the other method's keys, a sent result, field issues, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { inventoryCarrying: _, ...noK } = fa30.inputs;
  const { sharePrice: __, ...noS } = fa30Equity();
  const result = debtRestructuringResult(fa30.inputs);
  const bodies = [
    body(fa30.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ entries: [] }),
    withSample({ status: "calculated" }),
    withSample({ shares: "200000" }),
    body({ ...fa30Equity(), inventoryCarrying: "700000.00" }),
    body(noK),
    body(noS),
    withSample({ balance: 1000000 }),
    withSample({ method: "cash" }),
    withSample({ fairValue: `0${boundary}` }),
    ...errors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
