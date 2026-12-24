import { interpretInstruction, type SaleLeasebackInput } from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import { afterEach, expect, it } from "vitest";
import type { AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo } from "../support/company-db-snapshot.ts";
import { NEVER, saleLeasebackResult } from "../support/demo-answer-cases-sale-leaseback.ts";
import { claimExpectations } from "../support/sale-leaseback-claim-patterns.ts";
import { fa43Cases, fa43Sample } from "../support/sale-leaseback-cases.ts";
import {
  expectPrivate,
  saleLeasebackBody as body,
  sentContext,
  startSaleLeaseback as start,
  stopSaleLeaseback,
} from "../support/sale-leaseback-http.ts";

// S83 `saleLeaseback` (FAMA-88, D1336) AC 4 and 6: only the seven raw inputs are sent, by both
// the demo and the Copilot adapter; the server recomputes the result and sends only its whitelist
// (eleven figures and the two claims for a sale, the financial liability, the entry's total and
// the claims without one), never `status` or `transfer`. The sample, a–k, r1′, r2′, r3″, r3s and
// w are answered with their own claims only. Nothing is written. The rules, field issues and
// page spellings: ai-interpret-fa-s83-sale-leaseback-rules.test.ts.
afterEach(stopSaleLeaseback);

/** The sample's claims: 400,000.00 extra financing, and most rights stay. */
const sampleClaims =
  "Claims allowed for this result: Price 5400000.00 exceeds fair value: the 400000.00 excess is extra financing, a financial liability; market-terms lease value 3306432.77. Leaseback 3306432.77 is over half of fair value, so most rights stay: of the 2000000.00 gain, only 677426.89 is recognised, 1322573.11 retained.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "saleLeaseback")} ${sampleClaims}`,
  context: {
    scope: "saleLeaseback",
    teaching: true,
    language: "zh",
    input: fa43Sample,
    result: saleLeasebackResult(fa43Sample),
  },
});

it("saleLeaseback is the 107th interpret scope, right after projectSensitivity", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(116);
  expect(kinds[106]).toBe("saleLeaseback");
  expect(kinds[105]).toBe("projectSensitivity");
});

const sampleQuoted = ["1,983,859.66", "3,306,432.77", "677,426.89", "400,000.00", "会计原理"];
for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: saleLeaseback sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么使用权资产是 1,983,859.66？";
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
    expectPrivate(sentContext(adapter.calls[0]), fa43Sample, serialized);
  }, 60_000);

it("copilot: without a sale only three result keys are sent, nothing written", async () => {
  const { target, adapter } = await start("copilot");
  await expectNoWritesTo(target.filename, async () => {
    expect(await askInterpret(target, body(fa43Cases.i.input))).toMatchObject({ status: "answer" });
  });
  const context = sentContext(adapter.calls[0]);
  expect(context.result).toStrictEqual({
    financialLiability: "5400000.00",
    entryTotal: "5400000.00",
    claims: { pricing: "notSale", gainShare: "notSale" },
  });
  expect(adapter.calls[0]?.instruction).toContain(
    "Claims allowed for this result: The transfer is not a sale: the asset stays at 3000000.00;",
  );
  const serialized = [JSON.stringify(context), JSON.stringify(adapter.sent())];
  expectPrivate(context, fa43Cases.i.input, serialized);
});

/** The sample, a–k, r1′, r2′, r3″, r3s and w: all ten claim combinations and the rules' edges. */
const answered: [string, SaleLeasebackInput][] = [
  ["sample", fa43Sample],
  ...Object.entries(fa43Cases).map(([name, { input }]): [string, SaleLeasebackInput] => [
    name,
    input,
  ]),
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample, a–k, r1′, r2′, r3″, r3s and w say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(saleLeasebackResult(input));
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);
