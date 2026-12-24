import { interpretInstruction, type SafetyStockInput } from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import {
  ma43Contrasts as cases,
  ma43FieldErrors,
  ma43SafetyStock as ma43,
  ma43RuleBreaks as ruleBreaks,
  withMa43,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { NEVER, safetyStockResult } from "../support/demo-answer-cases-safety-stock.ts";
import { claimExpectations, methodPattern } from "../support/safety-stock-claim-patterns.ts";

// S85 `safetyStock` (FAMA-93, D1348) AC 5: only the thirteen raw inputs are sent, by both the demo
// and the Copilot adapter; the server recomputes the result and sends only its whitelist (the
// mean, every option's six figures, the lowest option and the two claims), never `status`, `tie`
// or `lowestIndex`. The sample, a, b, c, t, k0, u0, u0k0, m, r, z, o, x2′ and w are answered with
// their own claims only. The whole-set rules x1, x1′, x2, x2″ and x1+x2 are a 200 with `invalid`
// reaching no model; a field issue (n1–n10), a sent result or extra or missing keys are a 400
// reaching no model. Nothing is written.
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
const body = (input: object = ma43.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-01",
  scope: { kind: "safetyStock", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...ma43.inputs, ...change });

/** The sample's claims: the method sentence, 10.00 of safety stock, shortages still possible. */
const sampleClaims =
  "Claims allowed for this result: Mean lead-time demand is 100.00 and the reorder point 110.00; annual stockout cost 24.00, safety stock carrying cost 30.00, total 54.00. Total cost is lowest with 10.00 of safety stock: its carrying cost is below the stockout cost it saves. Shortages are still possible: expected shortage per order is 0.50.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "safetyStock")} ${sampleClaims}`,
  context: {
    scope: "safetyStock",
    teaching: true,
    language: "zh",
    input: ma43.inputs,
    result: safetyStockResult(ma43.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"', '"tie"', '"lowestIndex"'];
const option = [
  "safetyStock",
  "reorderPoint",
  "expectedShortage",
  "stockoutCost",
  "carryingCost",
  "totalCost",
];
type SentResult = {
  meanDemand: string;
  options: Record<string, string>[];
  lowest: Record<string, string>;
};

/** The whole outbound context: five keys, the thirteen inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: SafetyStockInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as SentResult;
  expect(keys(result)).toEqual(["meanDemand", "options", "lowest", "claims"]);
  expect(result.meanDemand).toMatch(/^\d+\.\d\d$/u);
  for (const shown of [...result.options, result.lowest]) {
    expect(keys(shown)).toEqual(option);
    for (const value of Object.values(shown)) expect(value).toMatch(/^\d+\.\d\d$/u);
  }
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

it("safetyStock is the interpret scope right after customerLoyaltyPoints (D1347 ⑥)", () => {
  const kinds = aiInterpretScopeSchema.options.map((scope) => scope.shape.kind.value);
  expect(kinds[kinds.indexOf("safetyStock") - 1]).toBe("customerLoyaltyPoints");
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: safetyStock sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么保险储备取 10？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["100.00", "110.00", "54.00", "0.50", "管理会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma43.inputs, serialized);
  }, 60_000);

/** The sample and every contrast: all four claim pairs and every boundary. */
const answered: [string, SafetyStockInput][] = [
  ["sample", ma43.inputs],
  ...Object.entries(cases).map(([name, { inputs }]): [string, SafetyStockInput] => [name, inputs]),
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample, a, b, c, t, k0, u0, u0k0, m, r, z, o, x2′ and w say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(safetyStockResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).toMatch(methodPattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

/** The page's text as sent: the 20-character boundary, padded text and normalised spellings. */
const boundary = "12".padStart(20, "0");
const spellings: [string, SafetyStockInput][] = [
  ["20 characters with leading zeros", withMa43({ ordersPerYear: boundary })],
  ["padded with spaces", withMa43({ ordersPerYear: `  ${boundary}  ` })],
  ["leading zeros and one place", withMa43({ demand1: "080", stockoutCostPerUnit: "4.0" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: safetyStock takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(safetyStockResult(input));
    }
  },
);

it.each(["demo", "copilot"] as const)(
  "%s: x1, x1′, x2, x2″ and x1+x2 break a whole-set rule: 200 with invalid, no model asked",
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

it("safetyStock rejects a sent result, n1–n10, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { demand5: _, ...noDemand } = ma43.inputs;
  const result = safetyStockResult(ma43.inputs);
  const bodies = [
    body(ma43.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ meanDemand: result.meanDemand }),
    withSample({ status: "calculated" }),
    body(noDemand),
    withSample({ ordersPerYear: 12 }),
    withSample({ ordersPerYear: `0${boundary}` }),
    ...ma43FieldErrors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
