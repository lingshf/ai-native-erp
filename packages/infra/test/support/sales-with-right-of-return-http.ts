import {
  type SalesWithRightOfReturnInput,
  salesWithRightOfReturnClaimValues,
} from "@erp/core/application";
import { fa46SalesWithRightOfReturn } from "@erp/core/textbook";
import { expect } from "vitest";
import type { AiCall } from "./ai-intent.ts";

// FAMA-94 `salesWithRightOfReturn` (D1352): the request body and the privacy check of the whole
// outbound context both FA-46 interpret test files share; the server is interpret-http-fixture.ts.
const fa46Sample: SalesWithRightOfReturnInput = fa46SalesWithRightOfReturn.inputs;
export const salesWithRightOfReturnBody = (input: object = fa46Sample, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "salesWithRightOfReturn", input, ...scope },
  teaching: true,
  language: "zh",
});
export const withSample = (change: Record<string, unknown>) =>
  salesWithRightOfReturnBody({ ...fa46Sample, ...change });

export const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"', '"numerator"', '"denominator"'];
const inputKeys =
  "quantitySold unitPrice unitCost expectedReturnRate revisedReturnRate unitsReturned".split(" ");
const resultKeys = (
  "refundLiabilityAtSale returnAssetAtSale refundLiabilityChange returnAssetChange " +
  "refundLiability returnAsset refundsPaid returnedGoodsCost refundLiabilityLeft returnAssetLeft " +
  "revenueAtSale costAtSale revenueChange costChange cumulativeRevenue cumulativeCost claims"
).split(" ");

/** The whole outbound context: five keys, the six inputs and the 17-key whitelist. */
export function expectPrivate(
  context: Record<string, unknown>,
  input: SalesWithRightOfReturnInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(inputKeys);
  const result = context.result as Record<string, unknown> & { claims: Record<string, unknown> };
  expect(keys(result)).toEqual(resultKeys);
  expect(keys(result.claims)).toEqual(["reestimate", "settlement"]);
  const values = salesWithRightOfReturnClaimValues;
  expect(values.reestimate).toContain(result.claims.reestimate);
  expect(values.settlement).toContain(result.claims.settlement);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}
