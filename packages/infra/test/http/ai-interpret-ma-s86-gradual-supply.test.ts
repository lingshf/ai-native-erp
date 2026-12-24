import { type GradualSupplyInput, interpretInstruction } from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import {
  ma44Contrasts as cases,
  ma44FieldErrors,
  ma44GradualSupply as ma44,
  ma44RuleBreaks as ruleBreaks,
  withMa44,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { gradualSupplyResult, NEVER } from "../support/demo-answer-cases-gradual-supply.ts";
import { claimExpectations, methodPattern } from "../support/gradual-supply-claim-patterns.ts";

// S86 `gradualSupply` (FAMA-95, D1353) AC 5: only the eight raw inputs are sent, by both the demo
// and the Copilot adapter; the server recomputes the result and sends only its whitelist (the
// making column's nine figures, the buying column's eight and the two claims), never `status` or
// the exact costs behind the claims. The sample and every contrast are answered with their own
// claims only. The whole-set rule (x1, x2) is a 200 with `invalid` reaching no model; a field
// issue (n1–n10), a sent result or extra or missing keys are a 400 reaching no model. Nothing is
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
const body = (input: object = ma44.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-01",
  scope: { kind: "gradualSupply", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...ma44.inputs, ...change });

/** The sample's claims: the method sentence, making cheaper, a trade-off. */
const sampleClaims =
  "Claims allowed for this result: Make (gradual supply): lot 3,000.00, delivered over 60.00 days, inventory cost 1,440.00, acquisition cost 10,800.00, total 12,240.00. Buy (basic model): order quantity 300.00, inventory cost 240.00, acquisition cost 14,400.00, total 14,640.00. Making costs less in total than buying. One option costs less to acquire and the other less to hold, so the totals are compared.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "gradualSupply")} ${sampleClaims}`,
  context: {
    scope: "gradualSupply",
    teaching: true,
    language: "zh",
    input: ma44.inputs,
    result: gradualSupplyResult(ma44.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"', '"inventorySquared"', '"usedShare"'];
const buyKeys = [
  "carryingCost",
  "lot",
  "peakStock",
  "averageStock",
  "lotsPerYear",
  "inventoryCost",
  "acquisitionCost",
  "totalCost",
];
const makeKeys = ["carryingCost", "lot", "deliveryDays", ...buyKeys.slice(2)];
type SentResult = { make: Record<string, string>; buy: Record<string, string> };

/** The whole outbound context: five keys, the eight inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: GradualSupplyInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as SentResult;
  expect(keys(result)).toEqual(["make", "buy", "claims"]);
  expect(keys(result.make)).toEqual(makeKeys);
  expect(keys(result.buy)).toEqual(buyKeys);
  for (const value of [...Object.values(result.make), ...Object.values(result.buy)])
    expect(value).toMatch(/^\d+\.\d\d$/u);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

it("gradualSupply is the interpret scope right after salesWithRightOfReturn (D1353 ⑥, FA-46 merged first)", () => {
  const kinds = aiInterpretScopeSchema.options.map((scope) => scope.shape.kind.value);
  expect(kinds[kinds.indexOf("gradualSupply") - 1]).toBe("salesWithRightOfReturn");
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: gradualSupply sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么自制更便宜？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["3,000.00", "12,240.00", "14,640.00", "管理会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma44.inputs, serialized);
  }, 60_000);

/** The sample and every contrast: all six claim pairs and every boundary. */
const answered: [string, GradualSupplyInput][] = [
  ["sample", ma44.inputs],
  ...Object.entries(cases).map(([name, { inputs }]): [string, GradualSupplyInput] => [
    name,
    inputs,
  ]),
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample and every contrast (a–h, t, o, x3, w–w3) say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(gradualSupplyResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).toMatch(methodPattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

/** The page's text as sent: the 20-character boundary, padded text and normalised spellings. */
const boundary = "3600".padStart(20, "0");
const spellings: [string, GradualSupplyInput][] = [
  ["20 characters with leading zeros", withMa44({ annualDemand: boundary })],
  ["padded with spaces", withMa44({ annualDemand: `  ${boundary}  ` })],
  ["leading zeros and one place", withMa44({ dailyUsage: "010", setupCost: "600.0" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: gradualSupply takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(gradualSupplyResult(input));
    }
  },
);

it.each(["demo", "copilot"] as const)(
  "%s: x1 and x2 break the whole-set rule: 200 with invalid, no model asked",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const { inputs, issues } of ruleBreaks)
      expect(await askInterpret(target, body(inputs))).toEqual({
        status: "invalid",
        issues: issues.map((code) => ({ path: [], code })),
      });
    expect(adapter.calls).toEqual([]);
  },
);

it("gradualSupply rejects a sent result, n1–n10, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { buyUnitPrice: _, ...noPrice } = ma44.inputs;
  const result = gradualSupplyResult(ma44.inputs);
  const bodies = [
    body(ma44.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ make: result.make }),
    withSample({ status: "calculated" }),
    body(noPrice),
    withSample({ annualDemand: 3600 }),
    withSample({ annualDemand: `0${boundary}` }),
    ...ma44FieldErrors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
