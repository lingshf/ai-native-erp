import type { SignificantFinancingInput } from "@erp/core/application";
import { fa48FieldErrors, withFa48 } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  sfcInput,
  significantFinancingResult,
} from "../support/demo-answer-cases-significant-financing.ts";
import {
  startInterpretFixture as start,
  stopInterpretFixture,
} from "../support/interpret-http-fixture.ts";
import {
  significantFinancingBody as body,
  expectPrivate,
  fa48Sample as sample,
  sentContext,
  withSample,
} from "../support/significant-financing-http.ts";

// S88 `significantFinancing` (FAMA-98, D1364): there is no whole-set rule, so this file holds only
// the field rules and the strict schema. A field issue (n1–n14), a sent result or extra, missing
// or non-text keys are a 400 reaching no model; the page's spellings (padded, leading zeros,
// decimals, 20 characters) are answered with the parsed input and the sample's own whitelist,
// and no valid input, the range ends included, is ever answered `invalid`.
afterEach(stopInterpretFixture);

const spellings: [string, SignificantFinancingInput][] = [
  ["padded with leading zeros", sfcInput(withFa48({ consideration: " 01210000 ", years: "02" }))],
  ["decimals", sfcInput(withFa48({ consideration: "1210000.00", discountRate: "10.0" }))],
  ["20 characters", sfcInput(withFa48({ consideration: "00000000001210000.00" }))],
];
it.each(["demo", "copilot"] as const)(
  "%s: significantFinancing takes every page spelling and answers as for the sample",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(significantFinancingResult(sample));
    }
    expect(adapter.calls).toHaveLength(spellings.length);
  },
);

/** Each field's range ends, in both timings: every one is answered, none refused. */
const ends = [
  { consideration: "0.01" },
  { consideration: "9999999.99" },
  { years: "1" },
  { years: "10" },
  { discountRate: "0" },
  { discountRate: "30.00" },
  { consideration: "9999999.99", years: "10", discountRate: "30" },
].flatMap((change) =>
  ["deferred", "advance"].map((timing) => sfcInput(withFa48({ ...change, timing }))),
);
it("significantFinancing answers every valid input at its range ends, never invalid", async () => {
  const { target, adapter } = await start();
  for (const input of ends) {
    const result = await askInterpret(target, body(input));
    expect(result, JSON.stringify(input)).toMatchObject({ status: "answer" });
    expect(sentContext(adapter.calls.at(-1)).result).toStrictEqual(
      significantFinancingResult(input),
    );
  }
  expect(adapter.calls).toHaveLength(ends.length);
});

it("rejects a sent result, n1–n14, extra, missing or non-text keys", async () => {
  const { target, adapter } = await start();
  const { discountRate: _, ...noRate } = sample;
  const result = significantFinancingResult(sample);
  const bodies = [
    body(sample, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ transactionPrice: "1000000.00" }),
    withSample({ schedule: [] }),
    withSample({ status: "calculated" }),
    body(noRate),
    withSample({ discountRate: null }),
    withSample({ years: 2 }),
    withSample({ timing: " deferred" }),
    ...fa48FieldErrors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies)
    expect((await target.send("interpret", sent)).status, JSON.stringify(sent)).toBe(400);
  expect(adapter.calls).toEqual([]);
});
