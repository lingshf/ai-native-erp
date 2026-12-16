import {
  type DividendPolicyInput,
  dividendPolicyClaimValues,
  interpretInstruction,
} from "@erp/core/application";
import {
  ma28Contrasts as cases,
  ma28FieldErrors as errors,
  ma28DividendPolicy as ma28,
  withMa28,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { dividendPolicyResult, NEVER } from "../support/demo-answer-cases-dividend-policy.ts";
import { claimExpectations } from "../support/dividend-policy-claim-patterns.ts";

// S72 `dividendPolicy` (FAMA-68, D1265) AC 4–6: only the four shown raw inputs are sent, by both
// the demo and the Copilot adapter; the server recomputes the result and sends only its whitelist
// (eight keys, the claims two), never `status`. The sample and cases a–h are answered with their
// own claims only. A field issue (n1–n3), a sent result or extra or missing keys are a 400 that
// reaches no model, and nothing is written.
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
const body = (input: object = ma28.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "dividendPolicy", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...ma28.inputs, ...change });

/** The sample's claims: the residual policy pays the remaining 920,000 and 120,000 more. */
const sampleClaims =
  "Claims allowed for this result: Net income exceeds the equity the investment needs (1080000.00), so the residual policy funds the investment first and pays the remaining 920000.00 as dividends. Under the fixed payout policy the dividend is 40.00% of net income, or 800000.00; the residual policy pays 120000.00 more.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "dividendPolicy")} ${sampleClaims}`,
  context: {
    scope: "dividendPolicy",
    teaching: true,
    language: "zh",
    input: ma28.inputs,
    result: dividendPolicyResult(ma28.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"'];

/** The whole outbound context: five keys, the shown inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: DividendPolicyInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as { claims: Record<string, unknown> };
  expect(keys(result)).toEqual([
    "equityNeed",
    "residualDividend",
    "residualRetained",
    "externalEquity",
    "fixedDividend",
    "fixedRetained",
    "difference",
    "claims",
  ]);
  expect(keys(result.claims)).toEqual(["residual", "comparison"]);
  for (const [key, values] of Object.entries(dividendPolicyClaimValues))
    expect(values).toContain(result.claims[key]);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: dividendPolicy sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么剩余股利政策的股利多 120,000？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["920,000.00", "剩余股利政策的股利多 120,000.00", "管理会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma28.inputs, serialized);
  }, 60_000);

/** The sample and cases a–h: every claim value, all five branches and both `none` sentences. */
const answered: [string, DividendPolicyInput][] = [
  ["sample", ma28.inputs],
  ["a", cases.shortfall.inputs],
  ["b", cases.exact.inputs],
  ["c", cases.noPayout.inputs],
  ["d", cases.fullPayout.inputs],
  ["e", cases.noEquity.inputs],
  ["f", cases.allEquity.inputs],
  ["g", cases.samePaid.inputs],
  ["h", cases.neitherPays.inputs],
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
      const { claims, externalEquity } = dividendPolicyResult(input);
      const { said: own, unsaid } = claimExpectations(claims, externalEquity !== "0.00");
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

/** The page's text as sent: the 20-character boundary, padded text and the widest figures. */
const boundary = "00000000002000000.00";
const spellings: [string, DividendPolicyInput][] = [
  ["the widest residual dividend", cases.w1.inputs],
  ["the widest equity need", cases.w2.inputs],
  ["the widest new equity", cases.w3.inputs],
  ["the widest equal dividends", cases.w4.inputs],
  ["20 characters with leading zeros", withMa28({ netIncome: boundary })],
  ["padded with spaces", withMa28({ netIncome: `  ${boundary}  ` })],
  ["no places, leading zeros, -0", withMa28({ netIncome: "02000000", payoutRatio: "-0" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: dividendPolicy takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(dividendPolicyResult(input));
    }
  },
);

it("dividendPolicy rejects a sent result, n1–n3, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { payoutRatio: _, ...noPayoutRatio } = ma28.inputs;
  const result = dividendPolicyResult(ma28.inputs);
  const bodies = [
    body(ma28.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ equityNeed: "1080000.00" }),
    withSample({ status: "calculated" }),
    body(noPayoutRatio),
    withSample({ netIncome: 2000000 }),
    withSample({ netIncome: `0${boundary}` }),
    ...errors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
