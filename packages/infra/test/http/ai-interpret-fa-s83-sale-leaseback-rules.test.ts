import type { SaleLeasebackInput } from "@erp/core/application";
import { afterEach, expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import { saleLeasebackResult } from "../support/demo-answer-cases-sale-leaseback.ts";
import {
  fa43FieldAccepted,
  fa43FieldErrors,
  fa43RuleBreaks,
  fa43Sample,
  withFa43,
} from "../support/sale-leaseback-cases.ts";
import {
  expectPrivate,
  saleLeasebackBody as body,
  sentContext,
  startSaleLeaseback as start,
  stopSaleLeaseback,
  withSample,
} from "../support/sale-leaseback-http.ts";

// S83 `saleLeaseback` (FAMA-88, D1336) AC 4 and 6: the whole-set rules r1, r1s, r2, r3, r3′ and
// r13 are a 200 with `invalid` reaching no model; a field issue (n1–n8), another transfer, a sent
// result or extra or missing keys are a 400 reaching no model; n8's 20-character twin, n9's padded
// rent and the page's other spellings are answered with the parsed input and the whitelist.
afterEach(stopSaleLeaseback);

const spellings: [string, SaleLeasebackInput][] = [
  ["n8 at 20 characters", fa43FieldAccepted["n8 at 20"]],
  ["n9: a padded rent", fa43FieldAccepted.n9],
  ["leading zeros and one place", withFa43({ price: "05400000", discountRate: "5.0" })],
  ["a whole term with a leading zero", withFa43({ term: "010" })],
  ["without a sale", withFa43({ transfer: "notSale" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: saleLeaseback takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      const parsed = context.input as SaleLeasebackInput;
      expectPrivate(context, parsed, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(saleLeasebackResult(input));
    }
  },
);

it.each(["demo", "copilot"] as const)(
  "%s: r1, r1s, r2, r3, r3′ and r13 break a whole-set rule: 200 with invalid, no model asked",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, { input, code }] of Object.entries(fa43RuleBreaks))
      expect(await askInterpret(target, body(input)), name).toEqual({
        status: "invalid",
        issues: [{ path: [], code }],
      });
    expect(adapter.calls).toEqual([]);
  },
);

it("saleLeaseback rejects a sent result, n1–n8, another transfer, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { discountRate: _, ...noDiscountRate } = fa43Sample;
  const result = saleLeasebackResult(fa43Sample);
  const bodies = [
    body(fa43Sample, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ rightOfUseAsset: "1983859.66" }),
    withSample({ status: "calculated" }),
    withSample({ transfer: "other" }),
    withSample({ transfer: "" }),
    body(noDiscountRate),
    withSample({ discountRate: null }),
    withSample({ term: 10 }),
    ...Object.values(fa43FieldErrors).map(({ input }) => body(input)),
  ];
  for (const sent of bodies)
    expect((await target.send("interpret", sent)).status, JSON.stringify(sent)).toBe(400);
  expect(adapter.calls).toEqual([]);
});
