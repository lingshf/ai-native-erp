import {
  interpretInstruction,
  type LessorLeaseInput,
  lessorLeaseClaimValues,
} from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import {
  fa38Contrasts as cases,
  fa38FieldErrors as errors,
  fa38LessorLease as fa38,
  fa38RuleBreaks as ruleBreaks,
  withFa38,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { lessorLeaseResult, NEVER } from "../support/demo-answer-cases-lessor-lease.ts";
import { claimExpectations } from "../support/lessor-lease-claim-patterns.ts";

// S77 `lessorLease` (FAMA-75, D1309) AC 5: only the five raw inputs are sent, by both the demo and
// the Copilot adapter; the server recomputes the result and sends only its whitelist (nine keys,
// the four finance amounts null for an operating lease, the claims two), never `status` and never
// the schedule. The sample, a–f and e′ are answered with their own claims only. The whole-set
// rule n4 is a 200 with `invalid` reaching no model; a field issue (n1–n4″), a sent result or extra
// or missing keys (n3′) are a 400 reaching no model. Nothing is written.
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
const body = (input: object = fa38.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "lessorLease", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...fa38.inputs, ...change });

/** The sample's claims: both tests met, a finance lease. */
const sampleClaims =
  "Claims allowed for this result: The 5-period term is at least 75% of the 6-period useful life, so the term test is met. The receipts' present value of 421236.38 is at least 90% of the 436181.54 fair value, so the present-value test is met. So it is a finance lease: gross investment 520000.00, net investment 436181.54, unearned finance income 83818.46.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "lessorLease")} ${sampleClaims}`,
  context: {
    scope: "lessorLease",
    teaching: true,
    language: "zh",
    input: fa38.inputs,
    result: lessorLeaseResult(fa38.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"', '"schedule"', '"opening"', '"receipt"'];
const whitelist = [
  "receiptsPresentValue",
  "fairValue",
  "classification",
  "grossInvestment",
  "netInvestment",
  "unearnedFinanceIncome",
  "firstPeriodInterest",
  "totalRentalIncome",
  "claims",
];
const financeOnly = whitelist.slice(3, 7);

/** The whole outbound context: five keys, the five inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: LessorLeaseInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as Record<string, unknown> & { claims: Record<string, unknown> };
  expect(keys(result)).toEqual(whitelist);
  expect(keys(result.claims)).toEqual(["term", "presentValue"]);
  for (const [key, values] of Object.entries(lessorLeaseClaimValues))
    expect(values).toContain(result.claims[key]);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

it("lessorLease is the 94th interpret scope", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(109);
  expect(kinds[94]).toBe("lessorLease");
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: lessorLease sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么这是融资租赁？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["421,236.38", "436,181.54", "520,000.00", "83,818.46", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), fa38.inputs, serialized);
  }, 60_000);

it.each(["demo", "copilot"] as const)(
  "%s: c, an operating lease, sends the four finance amounts as null",
  async (mode) => {
    const { target, adapter } = await start(mode);
    const { inputs } = cases.operating;
    expect(await askInterpret(target, body(inputs))).toMatchObject({ status: "answer" });
    const context = sentContext(adapter.calls[0]);
    const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
    expectPrivate(context, inputs, [JSON.stringify(context), ...sent]);
    const result = context.result as Record<string, unknown>;
    expect(result.classification).toBe("operating");
    for (const key of financeOnly) expect(result[key], key).toBeNull();
    expect(result.totalRentalIncome).toBe("500000.00");
  },
);

/** The sample, a–f and e′: all four claim cells and both classifications. */
const answered: [string, LessorLeaseInput][] = [
  ["sample", fa38.inputs],
  ["a", cases.longLife.inputs],
  ["b", cases.largeResidual.inputs],
  ["c", cases.operating.inputs],
  ["d", cases.exactTerm.inputs],
  ["e", cases.exactPresentValue.inputs],
  ["e′", cases.belowPresentValue.inputs],
  ["f", cases.noResidual.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample, a–f and e′ say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(lessorLeaseResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

/** The page's text as sent: the 20-character boundary, padded text and normalised spellings. */
const boundary = "00000000000020000.00";
const spellings: [string, LessorLeaseInput][] = [
  ["20 characters with leading zeros", withFa38({ unguaranteedResidual: boundary })],
  ["padded with spaces", withFa38({ unguaranteedResidual: `  ${boundary}  ` })],
  ["leading zeros and one place", withFa38({ periods: "05", ratePercent: "6.0" })],
  ["whole amounts", withFa38({ rent: "100000", unguaranteedResidual: "20000" })],
  ["n4′ a term equal to the useful life", cases.termEqualsLife.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: lessorLease takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(lessorLeaseResult(input));
    }
  },
);

it.each(["demo", "copilot"] as const)(
  "%s: n4 breaks the whole-set rule: 200 with invalid, no model asked",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const { inputs } of ruleBreaks)
      expect(await askInterpret(target, body(inputs))).toEqual({
        status: "invalid",
        issues: [{ path: [], code: "term_exceeds_life" }],
      });
    expect(adapter.calls).toEqual([]);
  },
);

it("lessorLease rejects a sent result, n1–n4″, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { usefulLife: _, ...noUsefulLife } = fa38.inputs;
  const result = lessorLeaseResult(fa38.inputs);
  const bodies = [
    body(fa38.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ classification: "finance" }),
    withSample({ status: "calculated" }),
    body(noUsefulLife),
    withSample({ periods: 5 }),
    withSample({ unguaranteedResidual: `0${boundary}` }),
    ...errors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
