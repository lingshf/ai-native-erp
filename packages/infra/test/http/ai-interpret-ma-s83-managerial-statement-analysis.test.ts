import {
  interpretInstruction,
  type ManagerialStatementAnalysisInput,
  managerialStatementAnalysisClaimValues,
} from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import {
  ma41Contrasts as cases,
  ma41FieldErrors,
  ma41ManagerialStatementAnalysis as ma41,
  ma41RuleBreaks as ruleBreaks,
  withMa41,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import {
  managerialStatementAnalysisResult,
  NEVER,
} from "../support/demo-answer-cases-managerial-statement-analysis.ts";
import {
  claimExpectations,
  factorPattern,
  methodPattern,
} from "../support/managerial-statement-analysis-claim-patterns.ts";

// S83 `managerialStatementAnalysis` (FAMA-89, D1337) AC 5: only the ten raw inputs are sent, by
// both the demo and the Copilot adapter; the server recomputes the result and sends only its
// whitelist (both years' ten figures, the two steps, the four effects and the two claims), never
// `status`. The sample, a–k, z′, u, o, r, x2′ and x3′ are answered with their own claims only. The
// whole-set rules x1, x1′, x2, x2″, x3, x3″ and x1+x2 are a 200 with `invalid` reaching no model; a
// field issue (n1–n8), a sent result or extra or missing keys are a 400 reaching no model. Nothing
// is written.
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
const body = (input: object = ma41.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "managerialStatementAnalysis", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...ma41.inputs, ...change });

/** The sample's claims: the method and substitution sentences, a positive spread, leverage. */
const sampleClaims =
  "Claims allowed for this result: Prior year: RNOA 15.00%, after-tax interest rate 6.00%, leverage 0.50, ROE 19.50%; this year: 14.00%, 7.00%, 0.80, 19.60%; change 0.10 points. Chain substitution (RNOA, then the interest rate, then leverage) gives effects of -1.50, -0.50 and 2.10 points. This year's operating spread (7.00%) is positive: RNOA exceeds the after-tax interest rate, so debt raises ROE. The leverage change has the largest effect (2.10 points): ROE moved mainly with the share of debt.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "managerialStatementAnalysis")} ${sampleClaims}`,
  context: {
    scope: "managerialStatementAnalysis",
    teaching: true,
    language: "zh",
    input: ma41.inputs,
    result: managerialStatementAnalysisResult(ma41.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"', '"exact"', '"units"', '"ratios"'];
const whitelist = ["prior", "current", "steps", "effects", "claims"];
const year = [
  ...["equity", "netProfit", "operatingMargin", "turnover", "returnOnNetOperatingAssets"],
  ...["interestRate", "spread", "leverage", "leverageContribution", "returnOnEquity"],
];

/** The whole outbound context: five keys, the ten inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: ManagerialStatementAnalysisInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as Record<string, Record<string, unknown>> & {
    claims: { spread: string; mainDriver: string };
  };
  expect(keys(result)).toEqual(whitelist);
  expect([keys(result.prior), keys(result.current)]).toEqual([year, year]);
  expect(keys(result.steps)).toEqual(["afterOperating", "afterInterestRate"]);
  expect(keys(result.effects)).toEqual(["operating", "interestRate", "leverage", "total"]);
  expect(keys(result.claims)).toEqual(["spread", "mainDriver"]);
  expect(managerialStatementAnalysisClaimValues.spread).toContain(result.claims.spread);
  expect(managerialStatementAnalysisClaimValues.mainDriver).toContain(result.claims.mainDriver);
  for (const part of ["prior", "current", "steps", "effects"])
    for (const value of Object.values(result[part] ?? {}))
      expect(value, part).toMatch(/^-?\d+\.\d\d$/u);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

it("managerialStatementAnalysis is the 107th interpret scope, right after projectSensitivity", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(107);
  expect(kinds[106]).toBe("managerialStatementAnalysis");
  expect(kinds[105]).toBe("projectSensitivity");
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: managerialStatementAnalysis sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么权益净利率上升了？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["7,560,000.00", "19.60%", "-1.50", "2.10", "管理会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma41.inputs, serialized);
  }, 60_000);

/** The sample, a–k, z′, u, o, r, x2′ and x3′: all eleven claim pairs and every boundary. */
const answered: [string, ManagerialStatementAnalysisInput][] = [
  ["sample", ma41.inputs],
  ["a", cases.operatingDown.inputs],
  ["b", cases.interestRateLeads.inputs],
  ["c", cases.tied.inputs],
  ["d", cases.negativeOperating.inputs],
  ["e", cases.negativeInterestRate.inputs],
  ["f", cases.negativeProfit.inputs],
  ["g", cases.negativeTied.inputs],
  ["h", cases.zeroSpread.inputs],
  ["j", cases.zeroInterestRate.inputs],
  ["k", cases.zeroTied.inputs],
  ["z′", cases.spreadJustPositive.inputs],
  ["u", cases.unchanged.inputs],
  ["o", cases.zeroAtFloor.inputs],
  ["r", cases.roundingGap.inputs],
  ["x2′", cases.interestAtHundred.inputs],
  ["x3′", cases.leverageBelowHundred.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample, a–k, z′, u, o, r, x2′ and x3′ say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const claims = managerialStatementAnalysisResult(input).claims;
      const { said: own, unsaid } = claimExpectations(claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).toMatch(methodPattern);
      expect(said, name).toMatch(factorPattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

/** The page's text as sent: the 20-character boundary, padded text and normalised spellings. */
const boundary = "84000.00".padStart(20, "0");
const spellings: [string, ManagerialStatementAnalysisInput][] = [
  ["20 characters with leading zeros", withMa41({ currentInterest: boundary })],
  ["padded with spaces", withMa41({ currentInterest: `  ${boundary}  ` })],
  [
    "leading zeros and one place",
    withMa41({ currentRevenue: "07560000", priorNetDebt: "800000.0" }),
  ],
];
it.each(["demo", "copilot"] as const)(
  "%s: managerialStatementAnalysis takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(managerialStatementAnalysisResult(input));
    }
  },
);

it.each(["demo", "copilot"] as const)(
  "%s: x1, x1′, x2, x2″, x3, x3″ and x1+x2 break a whole-set rule: 200 with invalid, no model asked",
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

it("managerialStatementAnalysis rejects a sent result, n1–n8, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { currentNetDebt: _, ...noNetDebt } = ma41.inputs;
  const result = managerialStatementAnalysisResult(ma41.inputs);
  const bodies = [
    body(ma41.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ effects: result.effects }),
    withSample({ returnOnEquity: "19.60" }),
    withSample({ status: "calculated" }),
    body(noNetDebt),
    withSample({ currentInterest: 84000 }),
    withSample({ currentInterest: `0${boundary}` }),
    ...ma41FieldErrors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
