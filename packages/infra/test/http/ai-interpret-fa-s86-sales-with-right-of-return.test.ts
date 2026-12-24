import { interpretInstruction } from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import { fa46SalesWithRightOfReturn } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import type { AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo } from "../support/company-db-snapshot.ts";
import {
  NEVER,
  salesWithRightOfReturnResult,
} from "../support/demo-answer-cases-sales-with-right-of-return.ts";
import {
  startInterpretFixture as start,
  stopInterpretFixture,
} from "../support/interpret-http-fixture.ts";
import { claimExpectations } from "../support/sales-with-right-of-return-claim-patterns.ts";
import { answered } from "../support/sales-with-right-of-return-demo.ts";
import {
  salesWithRightOfReturnBody as body,
  expectPrivate,
  sentContext,
} from "../support/sales-with-right-of-return-http.ts";

// S86 `salesWithRightOfReturn` (FAMA-94, D1352): only the six raw inputs are sent, by both the
// demo and the Copilot adapter; the server recomputes the result and sends only its whitelist (the
// 16 figures and the two claims), never `status`. The sample, a–h, z, z2, all, x1′, r1–r3, u and w
// are answered with their own claims only. Nothing is written. The rule, field issues and page
// spellings: ai-interpret-fa-s86-sales-with-right-of-return-rules.test.ts.
afterEach(stopInterpretFixture);

const sample = fa46SalesWithRightOfReturn.inputs;

/** The sample's method, claims and total: the rate revised down, fewer units back. */
const sampleClaims =
  "Claims allowed for this result: At sale: refund liability 500000.00, return asset 400000.00, revenue 2000000.00, cost 1600000.00. The rate is revised down from 20.00% to 15.00%: the refund liability and return asset drop by 125000.00 and 100000.00, added to revenue and cost. Fewer than expected at 15.00% came back: after refunds of 300000.00, the remaining liability 75000.00 becomes revenue; after goods back at cost 240000.00, the remaining asset 60000.00 becomes cost. In total, revenue is 2200000.00 and cost 1760000.00.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "salesWithRightOfReturn")} ${sampleClaims}`,
  context: {
    scope: "salesWithRightOfReturn",
    teaching: true,
    language: "zh",
    input: sample,
    result: salesWithRightOfReturnResult(sample),
  },
});

it("salesWithRightOfReturn is the 113th interpret scope, right after safetyStock", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(115);
  expect(kinds[112]).toBe("salesWithRightOfReturn");
  expect(kinds[111]).toBe("safetyStock");
});

const sampleQuoted = ["125,000.00", "75,000.00", "2,200,000.00", "1,760,000.00", "会计原理"];
for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: salesWithRightOfReturn sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么余下的 75,000.00 确认为收入？";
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
      refundLiabilityAtSale: "500000.00",
      returnAssetAtSale: "400000.00",
      refundLiabilityChange: "-125000.00",
      returnAssetChange: "-100000.00",
      refundLiability: "375000.00",
      returnAsset: "300000.00",
      refundsPaid: "300000.00",
      returnedGoodsCost: "240000.00",
      refundLiabilityLeft: "75000.00",
      returnAssetLeft: "60000.00",
      revenueAtSale: "2000000.00",
      costAtSale: "1600000.00",
      revenueChange: "125000.00",
      costChange: "100000.00",
      cumulativeRevenue: "2200000.00",
      cumulativeCost: "1760000.00",
      claims: { reestimate: "lower", settlement: "fewer" },
    }),
  );
});

it.each(["demo", "copilot"] as const)(
  "%s: the sample, a–h, z, z2, all, x1′, r1–r3, u and w say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(salesWithRightOfReturnResult(input));
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);
