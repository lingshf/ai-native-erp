import type { CapitalStructureInput } from "@erp/core/application";
import {
  ma46CapitalStructure as ma46,
  ma46FieldErrors,
  ma46RuleBreaks as ruleBreaks,
  withMa46,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  body,
  expectPrivate,
  sentContext,
  start,
  stop,
  withSample,
} from "../support/capital-structure-http.ts";
import { capitalStructureResult } from "../support/demo-answer-cases-capital-structure.ts";

// S88 `capitalStructure` (FAMA-99, D1365) AC 5, the request's edges: every spelling the page
// sends (the 20-character boundary, padding, leading zeros, fewer places) is parsed and the
// whitelist recomputed from it; the whole-set rules (x1–x5) are a 200 with `invalid` reaching no
// model; a field issue (n1–n12), a number, a sent result, extra or missing keys are a 400
// reaching no model. The sent context and the claims are in
// ai-interpret-ma-s88-capital-structure.test.ts.
afterEach(stop);

/** The page's text as sent: the 20-character boundary, padded text and normalised spellings. */
const boundary = "5000000".padStart(20, "0");
const spellings: [string, CapitalStructureInput][] = [
  ["20 characters with leading zeros", withMa46({ ebit: boundary })],
  ["padded with spaces", withMa46({ ebit: `  ${boundary}  ` })],
  ["leading zeros, fewer places", withMa46({ ebit: "05000000", taxRate: "25.0", beta1: "1.20" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: capitalStructure takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(capitalStructureResult(input));
    }
  },
);

it.each(["demo", "copilot"] as const)(
  "%s: x1–x5 break the whole-set rules: 200 with invalid, no model asked",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const { inputs, issues } of ruleBreaks)
      expect(await askInterpret(target, body(inputs))).toEqual({
        status: "invalid",
        issues: issues.map((code) => ({ path: [], code })),
      });
    expect(adapter.calls).toEqual([]);
  },
);

it("capitalStructure rejects a sent result, n1–n12, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { riskFree: _, ...noRiskFree } = ma46.inputs;
  const result = capitalStructureResult(ma46.inputs);
  const bodies = [
    body(ma46.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ plan1: result.plan1 }),
    withSample({ afterTaxEbit: result.afterTaxEbit }),
    withSample({ status: "calculated" }),
    body(noRiskFree),
    withSample({ ebit: 5000000 }),
    withSample({ ebit: `0${boundary}` }),
    ...ma46FieldErrors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
