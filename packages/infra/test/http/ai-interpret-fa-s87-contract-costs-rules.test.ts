import type { ContractCostsInput } from "@erp/core/application";
import {
  fa47ContractCosts,
  fa47FieldErrors,
  fa47RuleBreaks,
  withFa47,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  contractCostsBody as body,
  expectPrivate,
  sentContext,
  withSample,
} from "../support/contract-costs-http.ts";
import { contractCostsResult } from "../support/demo-answer-cases-contract-costs.ts";
import {
  startInterpretFixture as start,
  stopInterpretFixture,
} from "../support/interpret-http-fixture.ts";

// S87 `contractCosts` (FAMA-96, D1361): the whole-set rule x1, x1″ and x1‴ (more months amortised
// than the period has) is a 200 with `invalid` reaching no model; a field issue (n1–n10), a sent
// result or extra, missing or non-text keys are a 400 reaching no model; the page's spellings
// (padded, leading zeros, decimals, 20 characters) are answered with the parsed input and the
// whitelist.
afterEach(stopInterpretFixture);

const sample = fa47ContractCosts.inputs;
const spellings: [string, ContractCostsInput][] = [
  [
    "padded with leading zeros",
    withFa47({ incrementalCost: " 0120000 ", amortisationMonths: "060" }),
  ],
  ["decimals", withFa47({ otherAcquisitionCost: "25000.00", costsToCome: "700000.5" })],
  ["20 characters", withFa47({ qualifyingFulfilmentCost: "00000000000360000.00" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: contractCosts takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      const parsed = context.input as ContractCostsInput;
      expectPrivate(context, parsed, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(contractCostsResult(input));
    }
    expect(adapter.calls).toHaveLength(spellings.length);
  },
);

it.each(["demo", "copilot"] as const)(
  "%s: x1, x1″ and x1‴ amortise more months than the period: 200 with invalid, no model asked",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const { inputs } of fa47RuleBreaks)
      expect(await askInterpret(target, body(inputs)), JSON.stringify(inputs)).toEqual({
        status: "invalid",
        issues: [{ path: [], code: "elapsed_exceeds_period" }],
      });
    expect(adapter.calls).toEqual([]);
  },
);

it("contractCosts rejects a sent result, n1–n10, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { costsToCome: _, ...noCostsToCome } = sample;
  const result = contractCostsResult(sample);
  const bodies = [
    body(sample, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ carryingTotal: "384000.00" }),
    withSample({ status: "calculated" }),
    body(noCostsToCome),
    withSample({ costsToCome: null }),
    withSample({ amortisationMonths: 60 }),
    ...fa47FieldErrors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies)
    expect((await target.send("interpret", sent)).status, JSON.stringify(sent)).toBe(400);
  expect(adapter.calls).toEqual([]);
});
