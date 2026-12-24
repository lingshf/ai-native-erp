import {
  interpretInstruction,
  type PortfolioRiskInput,
  portfolioRiskClaimValues,
} from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import {
  ma38Contrasts as cases,
  ma38FieldErrors as errors,
  ma38PortfolioRisk as ma38,
  withMa38,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { NEVER, portfolioRiskResult } from "../support/demo-answer-cases-portfolio-risk.ts";
import { claimExpectations, methodPattern } from "../support/portfolio-risk-claim-patterns.ts";

// S80 `portfolioRisk` (FAMA-83, D1322) AC 5: only the six raw inputs are sent, by both the demo
// and the Copilot adapter; the server recomputes the result and sends only its whitelist (four
// figures and the claim), never `status`. The sample, a–g and f′ are answered with their own
// claim only, and ρ = "-0" as c. There is no whole-set rule: a field issue (n1–n4, n2′), a sent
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
const body = (input: object = ma38.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "portfolioRisk", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...ma38.inputs, ...change });

/** The sample's claims: the method sentence, then part of the risk spread. */
const sampleClaims =
  "Claims allowed for this result: Portfolio return = 50.00% × 10.00% + 50.00% × 18.00% = 14.00%; portfolio standard deviation = √(50.00%² × 12.00%² + 50.00%² × 20.00%² + 2 × 50.00% × 50.00% × 0.20 × 12.00% × 20.00%) = 12.65%; weighted average standard deviation = 50.00% × 12.00% + 50.00% × 20.00% = 16.00%. The 12.65% portfolio standard deviation is below the 16.00% weighted average but not below 12.00%, the lower of the two, so on this page's basis it spreads part of the risk.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "portfolioRisk")} ${sampleClaims}`,
  context: {
    scope: "portfolioRisk",
    teaching: true,
    language: "zh",
    input: ma38.inputs,
    result: portfolioRiskResult(ma38.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"', '"exact"', '"units"', '"variance"'];
const whitelist = ["weightB", "portfolioReturn", "portfolioStdDev", "weightedStdDev", "claims"];

/** The whole outbound context: five keys, the six inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: PortfolioRiskInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as Record<string, unknown> & { claims: Record<string, unknown> };
  expect(keys(result)).toEqual(whitelist);
  expect(keys(result.claims)).toEqual(["diversification"]);
  expect(portfolioRiskClaimValues.diversification).toContain(result.claims.diversification);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

it("portfolioRisk is the 102nd interpret scope, right after fairValueMeasurement", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(113);
  expect(kinds[101]).toBe("portfolioRisk");
  expect(kinds[100]).toBe("fairValueMeasurement");
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: portfolioRisk sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么组合标准差低于加权平均？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["14.00%", "12.65%", "16.00%", "分散了一部分风险", "管理会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma38.inputs, serialized);
  }, 60_000);

/** The sample, a–g and f′: all three claim values, both shown-equal boundaries, one security. */
const answered: [string, PortfolioRiskInput][] = [
  ["sample", ma38.inputs],
  ["a", cases.perfect.inputs],
  ["b", cases.opposite.inputs],
  ["c", cases.uncorrelated.inputs],
  ["d", cases.onlyA.inputs],
  ["e", cases.onlyB.inputs],
  ["f", cases.shownEqual.inputs],
  ["f′", cases.shownLower.inputs],
  ["g", cases.risklessA.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample, a–g and f′ say only their own claim",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(portfolioRiskResult(input).claims);
      expect(said, name).toMatch(own);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).toMatch(methodPattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

it('demo: ρ = "-0" reads as zero and is answered as c', async () => {
  const { target } = await start();
  const zero = await askInterpret(target, withSample({ correlation: "-0" }));
  const c = await askInterpret(target, body(cases.uncorrelated.inputs));
  expect(zero).toMatchObject({ status: "answer" });
  expect(zero).toEqual(c);
});

/** The page's text as sent: the 20-character boundary, padded text and normalised spellings. */
const boundary = "00000000000000050.00";
const spellings: [string, PortfolioRiskInput][] = [
  ["20 characters with leading zeros", withMa38({ weightA: boundary })],
  ["padded with spaces", withMa38({ weightA: `  ${boundary}  ` })],
  ["leading zeros and one place", withMa38({ correlation: "00.2", returnA: "010" })],
  ["whole numbers", withMa38({ weightA: "50", stdDevB: "20" })],
  ["a negative zero correlation", withMa38({ correlation: "-0" })],
  ["the widest negative correlation", cases.w2.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: portfolioRisk takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(portfolioRiskResult(input));
    }
  },
);

it("portfolioRisk rejects a sent result, n1–n4, n2′, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { correlation: _, ...noCorrelation } = ma38.inputs;
  const result = portfolioRiskResult(ma38.inputs);
  const bodies = [
    body(ma38.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ portfolioStdDev: "12.65" }),
    withSample({ status: "calculated" }),
    body(noCorrelation),
    withSample({ weightA: 50 }),
    withSample({ weightA: `0${boundary}` }),
    ...errors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
