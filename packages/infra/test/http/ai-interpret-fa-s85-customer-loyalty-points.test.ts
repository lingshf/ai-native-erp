import { interpretInstruction } from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import { fa45CustomerLoyaltyPoints } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import type { AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo } from "../support/company-db-snapshot.ts";
import { claimExpectations } from "../support/customer-loyalty-points-claim-patterns.ts";
import { answered } from "../support/customer-loyalty-points-demo.ts";
import {
  customerLoyaltyPointsBody as body,
  expectPrivate,
  sentContext,
} from "../support/customer-loyalty-points-http.ts";
import {
  customerLoyaltyPointsResult,
  NEVER,
} from "../support/demo-answer-cases-customer-loyalty-points.ts";
import {
  startInterpretFixture as start,
  stopInterpretFixture,
} from "../support/interpret-http-fixture.ts";

// S85 `customerLoyaltyPoints` (FAMA-92, D1347) AC 4 and 5: only the eight raw inputs are sent, by
// both the demo and the Copilot adapter; the server recomputes the result and sends only its
// whitelist (seven figures, the two ratios and the two claims), never `status`. The sample, t,
// a–h, q, x1′, x3′, r1, r2, u and w are answered with their own claims only. Nothing is written.
// The rules, field issues and page spellings: ai-interpret-fa-s85-customer-loyalty-points-rules.
afterEach(stopInterpretFixture);

const sample = fa45CustomerLoyaltyPoints.inputs;
/** The sample's method sentence and claims: a discount shared in proportion, partly redeemed. */
const sampleClaims =
  "Claims allowed for this result: The points' stand-alone price is 9500.00. The contract price 100000.00 is below the total stand-alone price 109500.00, so the discount is shared in proportion: goods get 91324.20, points get 8675.80. Revenue follows 4500 redeemed of 9500 expected points: 4109.59 to date, 4109.59 this period, and a contract liability of 4566.21.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "customerLoyaltyPoints")} ${sampleClaims}`,
  context: {
    scope: "customerLoyaltyPoints",
    teaching: true,
    language: "zh",
    input: sample,
    result: customerLoyaltyPointsResult(sample),
  },
});

it("customerLoyaltyPoints is the 111th interpret scope, right after workingCapitalFinancing", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(114);
  expect(kinds[110]).toBe("customerLoyaltyPoints");
  expect(kinds[109]).toBe("workingCapitalFinancing");
});

const sampleQuoted = ["9,500.00", "91,324.20", "8,675.80", "4,109.59", "4,566.21", "会计原理"];
for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: customerLoyaltyPoints sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么积分只分得 8,675.80？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of sampleQuoted) expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), sample, serialized);
  }, 60_000);

it("copilot: the sample's whitelist is exactly its keys, nothing written", async () => {
  const { target, adapter } = await start("copilot");
  await expectNoWritesTo(target.filename, async () => {
    expect(await askInterpret(target, body())).toMatchObject({ status: "answer" });
  });
  expect(JSON.stringify(sentContext(adapter.calls[0]).result)).toBe(
    JSON.stringify({
      pointsStandalonePrice: "9500.00",
      standaloneTotal: "109500.00",
      goodsAllocated: "91324.20",
      pointsAllocated: "8675.80",
      cumulativeRevenue: "4109.59",
      currentRevenue: "4109.59",
      contractLiability: "4566.21",
      ratios: { goods: "91.32", points: "8.68" },
      claims: { allocation: "discounted", redemption: "partial" },
    }),
  );
});

it.each(["demo", "copilot"] as const)(
  "%s: the sample, t, a–h, q, x1′, x3′, r1, r2, u and w say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(customerLoyaltyPointsResult(input));
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);
