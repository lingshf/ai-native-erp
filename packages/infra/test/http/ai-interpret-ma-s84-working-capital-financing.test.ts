import {
  interpretInstruction,
  type WorkingCapitalFinancingInput,
  workingCapitalFinancingClaimValues,
} from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import {
  ma42Contrasts as cases,
  ma42FieldErrors,
  ma42RuleBreaks as ruleBreaks,
  ma42WorkingCapitalFinancing as ma42,
  withMa42,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import {
  NEVER,
  workingCapitalFinancingResult,
} from "../support/demo-answer-cases-working-capital-financing.ts";
import {
  claimExpectations,
  methodPattern,
} from "../support/working-capital-financing-claim-patterns.ts";

// S84 `workingCapitalFinancing` (FAMA-91, D1341) AC 5: only the six raw inputs are sent, by both
// the demo and the Copilot adapter; the server recomputes the result and sends only its whitelist
// (long-term sources, both points' five figures and the two claims), never `status`. The sample,
// a–e, z′, z″, r, g′, o, x2′, w and w2 are answered with their own claims only. The whole-set rules
// x1, x2 and x1+x2 are a 200 with `invalid` reaching no model; a field issue (n1–n8), a sent
// result or extra or missing keys are a 400 reaching no model. Nothing is written.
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
const body = (input: object = ma42.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "workingCapitalFinancing", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...ma42.inputs, ...change });

/** The sample's claims: the method sentence, a conservative strategy, borrowing at the peak. */
const sampleClaims =
  "Claims allowed for this result: Long-term sources 7,500,000.00; the long-term funding ratio is 1.25 at the trough and 0.50 at the peak. The trough ratio 1.25 is above 1: long-term sources also fund part of the temporary current assets, leaving 500,000.00 idle at the trough, a conservative strategy. At the peak, temporary debt funds the 2,500,000.00 of operating assets beyond long-term sources.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "workingCapitalFinancing")} ${sampleClaims}`,
  context: {
    scope: "workingCapitalFinancing",
    teaching: true,
    language: "zh",
    input: ma42.inputs,
    result: workingCapitalFinancingResult(ma42.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"', '"units"', '"freeSources"'];
const point = ["operatingCurrentAssets", "totalAssets", "temporaryDebt", "idleFunds", "ratio"];

/** The whole outbound context: five keys, the six inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: WorkingCapitalFinancingInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as Record<string, Record<string, unknown>> & {
    longTermSources: string;
    claims: { strategy: string; peakBorrowing: string };
  };
  expect(keys(result)).toEqual(["longTermSources", "trough", "peak", "claims"]);
  expect([keys(result.trough), keys(result.peak)]).toEqual([point, point]);
  expect(keys(result.claims)).toEqual(["strategy", "peakBorrowing"]);
  expect(workingCapitalFinancingClaimValues.strategy).toContain(result.claims.strategy);
  expect(workingCapitalFinancingClaimValues.peakBorrowing).toContain(result.claims.peakBorrowing);
  expect(result.longTermSources).toMatch(/^\d+\.\d\d$/u);
  for (const part of ["trough", "peak"])
    for (const value of Object.values(result[part] ?? {}))
      expect(value, part).toMatch(/^\d+\.\d\d$/u);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

it("workingCapitalFinancing is the interpret scope right after managerialStatementAnalysis", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  const at = kinds.indexOf("workingCapitalFinancing");
  expect(kinds[at - 1]).toBe("managerialStatementAnalysis");
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: workingCapitalFinancing sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么属于保守型筹资策略？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["7,500,000.00", "1.25", "0.50", "2,500,000.00", "管理会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma42.inputs, serialized);
  }, 60_000);

/** The sample, a–e, z′, z″, r, g′, o, x2′, w and w2: all five claim pairs and every boundary. */
const answered: [string, WorkingCapitalFinancingInput][] = [
  ["sample", ma42.inputs],
  ["a", cases.matching.inputs],
  ["b", cases.aggressive.inputs],
  ["c", cases.noPeakBorrowing.inputs],
  ["d", cases.matchingNoPeak.inputs],
  ["e", cases.peakCent.inputs],
  ["z′", cases.troughJustAbove.inputs],
  ["z″", cases.troughJustBelow.inputs],
  ["r", cases.roundedPeak.inputs],
  ["g′", cases.sourcesEqualLongTermAssets.inputs],
  ["o", cases.lowerBounds.inputs],
  ["x2′", cases.ratioHundred.inputs],
  ["w", cases.widest.inputs],
  ["w2", cases.widestDebt.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample, a–e, z′, z″, r, g′, o, x2′, w and w2 say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(workingCapitalFinancingResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).toMatch(methodPattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

/** The page's text as sent: the 20-character boundary, padded text and normalised spellings. */
const boundary = "2000000.00".padStart(20, "0");
const spellings: [string, WorkingCapitalFinancingInput][] = [
  ["20 characters with leading zeros", withMa42({ stableCurrentAssets: boundary })],
  ["padded with spaces", withMa42({ stableCurrentAssets: `  ${boundary}  ` })],
  ["leading zeros and one place", withMa42({ equity: "04000000", longTermDebt: "2500000.0" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: workingCapitalFinancing takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(workingCapitalFinancingResult(input));
    }
  },
);

it.each(["demo", "copilot"] as const)(
  "%s: x1, x2 and x1+x2 break a whole-set rule: 200 with invalid, no model asked",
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

it("workingCapitalFinancing rejects a sent result, n1–n8, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { equity: _, ...noEquity } = ma42.inputs;
  const result = workingCapitalFinancingResult(ma42.inputs);
  const bodies = [
    body(ma42.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ longTermSources: result.longTermSources }),
    withSample({ status: "calculated" }),
    body(noEquity),
    withSample({ equity: 4000000 }),
    withSample({ stableCurrentAssets: `0${boundary}` }),
    ...ma42FieldErrors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
