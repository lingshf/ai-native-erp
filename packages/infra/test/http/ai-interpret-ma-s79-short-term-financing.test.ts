import {
  interpretInstruction,
  type ShortTermFinancingInput,
  shortTermFinancingClaimValues,
} from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import {
  ma37Contrasts as cases,
  ma37FieldErrors as errors,
  ma37RuleBreaks as ruleBreaks,
  ma37ShortTermFinancing as ma37,
  withMa37,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import {
  NEVER,
  shortTermFinancingResult,
} from "../support/demo-answer-cases-short-term-financing.ts";
import {
  claimExpectations,
  methodPattern,
} from "../support/short-term-financing-claim-patterns.ts";

// S79 `shortTermFinancing` (FAMA-81, D1319) AC 5: only the five raw inputs are sent, by both the
// demo and the Copilot adapter; the server recomputes the result and sends only its whitelist
// (three figures and the claim), never `status`. The sample, a–d, b′ and e′ are answered with
// their own claim only. The whole-set rule e is a 200 with `invalid` reaching no model; a field
// issue (n1–n4), a sent result or extra or missing keys are a 400 reaching no model. Nothing is
// written.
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
const body = (input: object = ma37.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "shortTermFinancing", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...ma37.inputs, ...change });

/** The sample's claims: the method sentence, then borrowing to take the discount. */
const sampleClaims =
  "Claims allowed for this result: Cost of forgoing the discount = 2.00% ÷ (1 − 2.00%) × 360 ÷ (30 − 10) = 36.73%; effective loan rate = 12.00% ÷ (1 − 20.00%) = 15.00%. The 36.73% cost of forgoing the discount is above the 15.00% effective loan rate, so on this page's basis the company should borrow and pay within the discount period.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "shortTermFinancing")} ${sampleClaims}`,
  context: {
    scope: "shortTermFinancing",
    teaching: true,
    language: "zh",
    input: ma37.inputs,
    result: shortTermFinancingResult(ma37.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"', '"exact"', '"units"'];
const whitelist = ["forgoCost", "usableShare", "effectiveLoanRate", "claims"];

/** The whole outbound context: five keys, the five inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: ShortTermFinancingInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as Record<string, unknown> & { claims: Record<string, unknown> };
  expect(keys(result)).toEqual(whitelist);
  expect(keys(result.claims)).toEqual(["financing"]);
  expect(shortTermFinancingClaimValues.financing).toContain(result.claims.financing);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

it("shortTermFinancing is the 100th interpret scope, right after sustainableGrowth", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(103);
  expect(kinds[99]).toBe("shortTermFinancing");
  expect(kinds[98]).toBe("sustainableGrowth");
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: shortTermFinancing sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么应该借款享受折扣？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["36.73%", "15.00%", "应借入短期借款", "管理会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma37.inputs, serialized);
  }, 60_000);

/** The sample, a–d, b′ and e′: all three claim values, the equality boundary and its shown twin. */
const answered: [string, ShortTermFinancingInput][] = [
  ["sample", ma37.inputs],
  ["a", cases.forgo.inputs],
  ["b", cases.equal.inputs],
  ["b′", cases.shownEqual.inputs],
  ["c", cases.noDiscountDays.inputs],
  ["d", cases.noBalance.inputs],
  ["e′", cases.oneDay.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample, a–d, b′ and e′ say only their own claim",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(shortTermFinancingResult(input).claims);
      expect(said, name).toMatch(own);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).toMatch(methodPattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

/** The page's text as sent: the 20-character boundary, padded text and normalised spellings. */
const boundary = "00000000000000012.00";
const spellings: [string, ShortTermFinancingInput][] = [
  ["20 characters with leading zeros", withMa37({ loanRate: boundary })],
  ["padded with spaces", withMa37({ loanRate: `  ${boundary}  ` })],
  ["leading zeros and one place", withMa37({ loanRate: "012", compensatingBalance: "20.0" })],
  ["whole numbers and padded days", withMa37({ discountRate: "2", discountDays: "010" })],
  ["one day past the whole-set rule", cases.oneDay.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: shortTermFinancing takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(shortTermFinancingResult(input));
    }
  },
);

it.each(["demo", "copilot"] as const)(
  "%s: e breaks the whole-set rule: 200 with invalid, no model asked",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const { inputs } of ruleBreaks)
      expect(await askInterpret(target, body(inputs))).toEqual({
        status: "invalid",
        issues: [{ path: [], code: "credit_not_after_discount" }],
      });
    expect(adapter.calls).toEqual([]);
  },
);

it("shortTermFinancing rejects a sent result, n1–n4, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { compensatingBalance: _, ...noBalance } = ma37.inputs;
  const result = shortTermFinancingResult(ma37.inputs);
  const bodies = [
    body(ma37.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ forgoCost: "36.73" }),
    withSample({ status: "calculated" }),
    body(noBalance),
    withSample({ discountDays: 10 }),
    withSample({ loanRate: `0${boundary}` }),
    ...errors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
