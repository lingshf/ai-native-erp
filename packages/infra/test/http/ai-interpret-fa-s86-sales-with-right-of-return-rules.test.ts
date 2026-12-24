import type { SalesWithRightOfReturnInput } from "@erp/core/application";
import {
  fa46FieldErrors,
  fa46RuleBreaks,
  fa46SalesWithRightOfReturn,
  withFa46,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import { salesWithRightOfReturnResult } from "../support/demo-answer-cases-sales-with-right-of-return.ts";
import {
  startInterpretFixture as start,
  stopInterpretFixture,
} from "../support/interpret-http-fixture.ts";
import {
  salesWithRightOfReturnBody as body,
  expectPrivate,
  sentContext,
  withSample,
} from "../support/sales-with-right-of-return-http.ts";

// S86 `salesWithRightOfReturn` (FAMA-94, D1352): the whole-set rule x1, x1″ and x1‴ (more units
// returned than sold) is a 200 with `invalid` reaching no model; a field issue (n1–n10), a sent
// result or extra, missing or non-text keys are a 400 reaching no model; the page's spellings
// (padded, leading zeros, decimals, 20 characters) are answered with the parsed input and the
// whitelist.
afterEach(stopInterpretFixture);

const sample = fa46SalesWithRightOfReturn.inputs;
const spellings: [string, SalesWithRightOfReturnInput][] = [
  ["padded with leading zeros", withFa46({ quantitySold: " 05000 ", unitPrice: " 0500.5 " })],
  ["decimals", withFa46({ unitCost: "400.00", expectedReturnRate: "20.0" })],
  ["20 characters", withFa46({ unitCost: "00000000000000400.00" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: salesWithRightOfReturn takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      const parsed = context.input as SalesWithRightOfReturnInput;
      expectPrivate(context, parsed, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(salesWithRightOfReturnResult(input));
    }
    expect(adapter.calls).toHaveLength(spellings.length);
  },
);

it.each(["demo", "copilot"] as const)(
  "%s: x1, x1″ and x1‴ return more units than sold: 200 with invalid, no model asked",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const { inputs } of fa46RuleBreaks)
      expect(await askInterpret(target, body(inputs)), JSON.stringify(inputs)).toEqual({
        status: "invalid",
        issues: [{ path: [], code: "returned_exceeds_sold" }],
      });
    expect(adapter.calls).toEqual([]);
  },
);

it("salesWithRightOfReturn rejects a sent result, n1–n10, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { unitsReturned: _, ...noReturns } = sample;
  const result = salesWithRightOfReturnResult(sample);
  const bodies = [
    body(sample, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ refundLiability: "375000.00" }),
    withSample({ status: "calculated" }),
    body(noReturns),
    withSample({ unitsReturned: null }),
    withSample({ quantitySold: 5000 }),
    ...fa46FieldErrors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies)
    expect((await target.send("interpret", sent)).status, JSON.stringify(sent)).toBe(400);
  expect(adapter.calls).toEqual([]);
});
