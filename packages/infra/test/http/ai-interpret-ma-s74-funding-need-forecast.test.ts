import {
  type FundingNeedForecastInput,
  fundingNeedForecastClaimValues,
  interpretInstruction,
} from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import {
  ma29Contrasts as cases,
  ma29FieldErrors as errors,
  ma29FundingNeedForecast as ma29,
  ma29RuleBreaks as rules,
  withMa29,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import {
  fundingNeedForecastResult,
  NEVER,
} from "../support/demo-answer-cases-funding-need-forecast.ts";
import {
  claimExpectations,
  claimPatterns,
} from "../support/funding-need-forecast-claim-patterns.ts";

// S74 `fundingNeedForecast` (FAMA-70, D1278) AC 5: only the seven raw inputs are sent, by both the
// demo and the Copilot adapter; the server recomputes the result and sends only its whitelist
// (seven keys, the claims three), never `status`. The sample and cases a, a2, b, c, c2, c4, c3, e,
// e2, f and h are answered with their own claims only; c2 and c4 also give the reason (D1288). A
// field issue (n1–n3), a sent result or extra or missing keys (n3′) are a 400 and the whole-set
// rule (n4) a 200 `invalid`, both reaching no model, and nothing is written.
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
const body = (input: object = ma29.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "fundingNeedForecast", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...ma29.inputs, ...change });

/** The sample's claims: sales rise by 2,000,000 and 340,000 must be raised externally. */
const sampleClaims =
  "Claims allowed for this result: Forecast sales rise by 2000000.00; operating assets and spontaneous liabilities rise in proportion. Available financial assets (100000.00) and the increase in retained earnings (360000.00) meet part of the total financing need of 800000.00; 340000.00 must be raised externally.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "fundingNeedForecast")} ${sampleClaims}`,
  context: {
    scope: "fundingNeedForecast",
    teaching: true,
    language: "zh",
    input: ma29.inputs,
    result: fundingNeedForecastResult(ma29.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"'];

/** The whole outbound context: five keys, the seven inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: FundingNeedForecastInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as { claims: Record<string, unknown> };
  expect(keys(result)).toEqual([
    "salesChange",
    "operatingAssetIncrease",
    "operatingLiabilityIncrease",
    "totalFinancingNeed",
    "retainedEarningsIncrease",
    "externalFinancing",
    "claims",
  ]);
  expect(keys(result.claims)).toEqual(["sales", "financing", "offsets"]);
  for (const [key, values] of Object.entries(fundingNeedForecastClaimValues))
    expect(values).toContain(result.claims[key]);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

it("fundingNeedForecast is the 90th interpret scope", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(90);
  expect(kinds[89]).toBe("fundingNeedForecast");
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: fundingNeedForecast sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么还需外部融资 340,000？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["800,000.00", "还需外部融资 340,000.00", "管理会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma29.inputs, serialized);
  }, 60_000);

/** The sample and the fixed cases: every claim value, every branch a contrast witnesses. */
const answered: [string, FundingNeedForecastInput][] = [
  ["sample", ma29.inputs],
  ["a", cases.surplus.inputs],
  ["a2", cases.surplusUnoffset.inputs],
  ["b", cases.exact.inputs],
  ["c", cases.decline.inputs],
  ["c2", cases.declineNeed.inputs],
  ["c4", cases.declineNeedOffset.inputs],
  ["c3", cases.declineNone.inputs],
  ["e", cases.unchanged.inputs],
  ["e2", cases.unchangedNone.inputs],
  ["f", cases.fullPayout.inputs],
  ["h", cases.doubled.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample and cases a–h say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(fundingNeedForecastResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

it("c2 and c4 through the interface: offsets in the context, the reason in the answer (D1288)", async () => {
  const { target, adapter } = await start();
  for (const [input, offsets] of [
    [cases.declineNeed.inputs, "absent"],
    [cases.declineNeedOffset.inputs, "present"],
  ] as const) {
    const result = await askInterpret(target, body(input));
    const claims = (sentContext(adapter.calls.at(-1)).result as { claims: unknown }).claims;
    expect(claims).toEqual({ sales: "decrease", financing: "need", offsets });
    expect(result.status === "answer" && result.text).toMatch(claimPatterns.reason);
  }
});

it("fundingNeedForecast refuses n4 with a 200 invalid, calling no model", async () => {
  const { target, adapter } = await start();
  for (const rule of rules) {
    const response = await target.send("interpret", body(rule.inputs));
    expect(response.status).toBe(200);
    expect(await response.json()).toStrictEqual({
      status: "invalid",
      issues: rule.issues.map((code) => ({ path: [], code })),
    });
  }
  expect(adapter.calls).toEqual([]);
});

/** The page's text as sent: the 20-character boundary, padded text and the widest figures. */
const boundary = "00000000010000000.00";
const spellings: [string, FundingNeedForecastInput][] = [
  ["the widest need", cases.w1.inputs],
  ["the widest surplus", cases.w2.inputs],
  ["the widest fall", cases.w3.inputs],
  ["20 characters with leading zeros", withMa29({ baseSales: boundary })],
  ["padded with spaces", withMa29({ baseSales: `  ${boundary}  ` })],
  ["one place, leading zeros, -0", withMa29({ operatingAssets: "06000000.0", payoutRatio: "-0" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: fundingNeedForecast takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(fundingNeedForecastResult(input));
    }
  },
);

it("fundingNeedForecast rejects a sent result, n1–n3, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { financialAssets: _, ...noFinancialAssets } = ma29.inputs;
  const result = fundingNeedForecastResult(ma29.inputs);
  const bodies = [
    body(ma29.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ totalFinancingNeed: "800000.00" }),
    withSample({ status: "calculated" }),
    body(noFinancialAssets),
    withSample({ baseSales: 10000000 }),
    withSample({ baseSales: `0${boundary}` }),
    ...errors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
