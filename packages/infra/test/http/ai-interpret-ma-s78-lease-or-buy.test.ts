import {
  interpretInstruction,
  type LeaseOrBuyInput,
  leaseOrBuyClaimValues,
} from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import { afterEach, expect, it } from "vitest";
import {
  inputOf,
  type LeaseOrBuyCaseName,
  ruleBreak,
  sampleInput,
} from "../../../core/test/support/lease-or-buy.ts";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { leaseOrBuyResult, NEVER } from "../support/demo-answer-cases-lease-or-buy.ts";
import { claimExpectations } from "../support/lease-or-buy-claim-patterns.ts";

// S78 `leaseOrBuy` (FAMA-77, D1311) AC 5: only the eight raw inputs are sent, by both the demo and
// the Copilot adapter; the server recomputes the result and sends only its whitelist (sixteen
// keys, the claims two), never `status`. The sample, a–h and t1 are answered with their own
// claims only. The whole-set rule x is a 200 with `invalid` reaching no model; a field issue
// (n1–n3), a sent result or extra or missing keys are a 400 reaching no model. Nothing is written.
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
const body = (input: object = sampleInput, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "leaseOrBuy", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...sampleInput, ...change });

/** The sample's claims: leasing is better, and the residual is sold at a loss. */
const sampleClaims =
  "Claims allowed for this result: Net advantage of leasing 53382.00 is positive: after-tax rent costs 848234.25 in present value, less than the 901616.25 net cost of buying. Residual proceeds 200000.00 do not exceed book value 300000.00, so no gain is taxed (a loss saves tax); after tax the residual brings 225000.00. PV of tax shields 184398.75; PV of residual 113985.00; after-tax borrowing rate 6.00%, annuity factor 4.9173, discount factor 0.5066.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "leaseOrBuy")} ${sampleClaims}`,
  context: {
    scope: "leaseOrBuy",
    teaching: true,
    language: "zh",
    input: sampleInput,
    result: leaseOrBuyResult(sampleInput),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"'];
const whitelist = [
  ...["afterTaxBorrowingRate", "annuityFactor", "discountFactor", "annualDepreciation"],
  ...["depreciationTaxShield", "pvTaxShields", "bookValueAtEnd", "disposalGain", "gainTax"],
  ...["afterTaxResidual", "pvResidual", "netCostOfBuying", "afterTaxRent", "pvAfterTaxRent"],
  ...["netAdvantageOfLeasing", "claims"],
];

/** The whole outbound context: five keys, the eight inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: LeaseOrBuyInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as { claims: Record<string, unknown> };
  expect(keys(result)).toEqual(whitelist);
  expect(keys(result.claims)).toEqual(["decision", "residualTax"]);
  for (const [key, values] of Object.entries(leaseOrBuyClaimValues))
    expect(values).toContain(result.claims[key]);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

it("leaseOrBuy is the 96th interpret scope, right after lessorLease", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(108);
  expect(kinds.indexOf("leaseOrBuy")).toBe(kinds.indexOf("lessorLease") + 1);
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: leaseOrBuy sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么租赁更划算？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of [
          "53,382.00",
          "848,234.25",
          "901,616.25",
          "225,000.00",
          "4.9173",
          "1,200,000.00",
          "管理会计原理",
        ])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), sampleInput, serialized);
  }, 60_000);

/** The sample, a–h and t1: all four claim cells. */
const answered: LeaseOrBuyCaseName[] = ["sample", "a", "b", "c", "d", "e", "f", "g", "h", "t1"];
it.each(["demo", "copilot"] as const)(
  "%s: the sample, a–h and t1 say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const name of answered) {
      const input = inputOf(name);
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(leaseOrBuyResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
      expectPrivate(sentContext(adapter.calls.at(-1)), input, []);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

it.each(["demo", "copilot"] as const)(
  "%s: x breaks the whole-set rule: 200 with invalid, no model asked",
  async (mode) => {
    const { target, adapter } = await start(mode);
    expect(await askInterpret(target, body(ruleBreak))).toEqual({
      status: "invalid",
      issues: [{ path: [], code: "lease_exceeds_tax_life" }],
    });
    expect(adapter.calls).toEqual([]);
  },
);

it("leaseOrBuy rejects a sent result, n1–n3, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { residualRate: _, ...noResidualRate } = sampleInput;
  const result = leaseOrBuyResult(sampleInput);
  const bodies = [
    body(sampleInput, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ netAdvantageOfLeasing: "53382.00" }),
    withSample({ status: "calculated" }),
    body(noResidualRate),
    withSample({ taxLife: 8 }),
    withSample({ taxLife: "8.0" }),
    withSample({ taxRate: "100" }),
    withSample({ borrowingRate: "8%" }),
    withSample({ leaseTerm: "9", annualRent: "" }),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
