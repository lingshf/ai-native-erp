import type { UnequalLifeProjectsInput } from "@erp/core/application";
import {
  ma45FieldErrors,
  ma45UnequalLifeProjects as ma45,
  ma45RuleBreaks as ruleBreaks,
  withMa45,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import { unequalLifeProjectsResult } from "../support/demo-answer-cases-unequal-life-projects.ts";
import {
  body,
  expectPrivate,
  sentContext,
  start,
  stop,
  withSample,
} from "../support/unequal-life-projects-http.ts";

// S87 `unequalLifeProjects` (FAMA-97, D1362) AC 5, the request's edges: every spelling the page
// sends (the 20-character boundary, padding, leading zeros, fewer places) is parsed and the
// whitelist recomputed from it; the whole-set rule (x1, x1′) is a 200 with `invalid` reaching no
// model; a field issue (n1–n11), a number, a sent result, extra or missing keys are a 400
// reaching no model. The sent context and the claims are in
// ai-interpret-ma-s87-unequal-life-projects.test.ts.
afterEach(stop);

/** The page's text as sent: the 20-character boundary, padded text and normalised spellings. */
const boundary = "100000".padStart(20, "0");
const spellings: [string, UnequalLifeProjectsInput][] = [
  ["20 characters with leading zeros", withMa45({ investmentA: boundary })],
  ["padded with spaces", withMa45({ investmentA: `  ${boundary}  ` })],
  ["leading zeros and one place", withMa45({ lifeA: "03", discountRate: "10.0" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: unequalLifeProjects takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(unequalLifeProjectsResult(input));
    }
  },
);

it.each(["demo", "copilot"] as const)(
  "%s: x1 and x1′ break the whole-set rule: 200 with invalid, no model asked",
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

it("unequalLifeProjects rejects a sent result, n1–n11, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { discountRate: _, ...noRate } = ma45.inputs;
  const result = unequalLifeProjectsResult(ma45.inputs);
  const bodies = [
    body(ma45.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ projectA: result.projectA }),
    withSample({ commonLife: result.commonLife }),
    withSample({ status: "calculated" }),
    body(noRate),
    withSample({ lifeA: 3 }),
    withSample({ investmentA: `0${boundary}` }),
    ...ma45FieldErrors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
