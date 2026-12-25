import { interpretInstruction } from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import { afterEach, expect, it } from "vitest";
import type { AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo } from "../support/company-db-snapshot.ts";
import {
  NEVER,
  significantFinancingResult,
} from "../support/demo-answer-cases-significant-financing.ts";
import {
  startInterpretFixture as start,
  stopInterpretFixture,
} from "../support/interpret-http-fixture.ts";
import { claimExpectations } from "../support/significant-financing-claim-patterns.ts";
import { answered } from "../support/significant-financing-demo.ts";
import {
  significantFinancingBody as body,
  expectPrivate,
  fa48Sample as sample,
  sentContext,
} from "../support/significant-financing-http.ts";

// S88 `significantFinancing` (FAMA-98, D1364): only the four raw inputs are sent, by both the demo
// and the Copilot adapter; the server recomputes the result and sends only its whitelist (table
// 1's two results, table 2's first and last years and the two claims), never `status` or the
// yearly rows. The sample and every contrast are answered with their own claims only. Nothing is
// written. Field issues and page spellings: the -fields.test.ts beside this file.
afterEach(stopInterpretFixture);

/** The sample's method, claims and close: two years at 10%, the price below the consideration. */
const sampleClaims =
  "Claims allowed for this result: Year 1: interest income 100000.00, amortised cost " +
  "1100000.00; year 2: interest income 110000.00, amortised cost 1210000.00. An interval of 2 " +
  "years is over a year: the financing component is measured at 10.00% by the effective " +
  "interest method. The price 1000000.00 is 1210000.00 discounted at 10.00% for 2 years, below " +
  "the consideration: the difference 210000.00 is interest income over the 2 years. Revenue is " +
  "recognised at the price 1000000.00; the financing component is 210000.00.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "significantFinancing")} ${sampleClaims}`,
  context: {
    scope: "significantFinancing",
    teaching: true,
    language: "zh",
    input: sample,
    result: significantFinancingResult(sample),
  },
});

it("significantFinancing is the 117th interpret scope, right after unequalLifeProjects", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(118);
  expect(kinds[116]).toBe("significantFinancing");
  expect(kinds[115]).toBe("unequalLifeProjects");
});

const sampleQuoted = ["1,000,000.00", "210,000.00", "100,000.00", "110,000.00", "会计原理"];
for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: sends the raw input and the server's result, nothing written`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么交易价格是 1,000,000.00？";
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

it("copilot: the sample's whitelist is its 7 keys, no yearly rows", async () => {
  const { target, adapter } = await start("copilot");
  await expectNoWritesTo(target.filename, async () => {
    expect(await askInterpret(target, body())).toMatchObject({ status: "answer" });
  });
  expect(JSON.stringify(sentContext(adapter.calls[0]).result)).toBe(
    JSON.stringify({
      transactionPrice: "1000000.00",
      financingComponent: "210000.00",
      firstYearInterest: "100000.00",
      firstYearClosing: "1100000.00",
      lastYearInterest: "110000.00",
      lastYearClosing: "1210000.00",
      claims: { expedient: "notApplied", price: "below" },
    }),
  );
});

// The NEVER words are checked on the answer and on the allowed claims only: the fixed
// instruction itself names what is never to be discussed ("journal entries", "leasing").
it.each(["demo", "copilot"] as const)(
  "%s: the sample and every contrast say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(significantFinancingResult(input));
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);
