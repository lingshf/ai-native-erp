import type { CustomerLoyaltyPointsInput } from "@erp/core/application";
import {
  fa45CustomerLoyaltyPoints,
  fa45FieldErrors,
  fa45RuleBreaks,
  withFa45,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  customerLoyaltyPointsBody as body,
  expectPrivate,
  sentContext,
  withSample,
} from "../support/customer-loyalty-points-http.ts";
import { customerLoyaltyPointsResult } from "../support/demo-answer-cases-customer-loyalty-points.ts";
import {
  startInterpretFixture as start,
  stopInterpretFixture,
} from "../support/interpret-http-fixture.ts";

// S85 `customerLoyaltyPoints` (FAMA-92, D1347) AC 5: the whole-set rules x1, x2, x3, x3″, q′,
// x1+x2 and x2+x3 are a 200 with `invalid` (only the first rule broken) reaching no model; a
// field issue (n1–n10), a sent result or extra, missing or non-text keys are a 400 reaching no
// model; the page's spellings (padded, leading zeros, whole amounts, 20 characters) are answered
// with the parsed input and the whitelist.
afterEach(stopInterpretFixture);

const sample = fa45CustomerLoyaltyPoints.inputs;
const spellings: [string, CustomerLoyaltyPointsInput][] = [
  [
    "padded with leading zeros",
    withFa45({ contractPrice: " 0100000.5 ", pointsGranted: " 010000 " }),
  ],
  [
    "whole amounts",
    withFa45({ contractPrice: "100000", pointValue: "1", priorPointsRevenue: "0" }),
  ],
  ["20 characters", withFa45({ goodsStandalonePrice: "00000000000100000.00" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: customerLoyaltyPoints takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      const parsed = context.input as CustomerLoyaltyPointsInput;
      expectPrivate(context, parsed, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(customerLoyaltyPointsResult(input));
    }
    expect(adapter.calls).toHaveLength(spellings.length);
  },
);

it.each(["demo", "copilot"] as const)(
  "%s: x1, x2, x3, x3″, q′, x1+x2 and x2+x3 break a whole-set rule: 200 with invalid, no model asked",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const { inputs, issues } of fa45RuleBreaks)
      expect(await askInterpret(target, body(inputs)), JSON.stringify(inputs)).toEqual({
        status: "invalid",
        issues: issues.map((code) => ({ path: [], code })),
      });
    expect(adapter.calls).toEqual([]);
  },
);

it("customerLoyaltyPoints rejects a sent result, n1–n10, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { priorPointsRevenue: _, ...noPrior } = sample;
  const result = customerLoyaltyPointsResult(sample);
  const bodies = [
    body(sample, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ pointsAllocated: "8675.80" }),
    withSample({ status: "calculated" }),
    body(noPrior),
    withSample({ pointsGranted: null }),
    withSample({ contractPrice: 100000 }),
    ...fa45FieldErrors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies)
    expect((await target.send("interpret", sent)).status, JSON.stringify(sent)).toBe(400);
  expect(adapter.calls).toEqual([]);
});
