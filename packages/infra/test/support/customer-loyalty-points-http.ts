import {
  type CustomerLoyaltyPointsInput,
  customerLoyaltyPointsClaimValues,
} from "@erp/core/application";
import { fa45CustomerLoyaltyPoints } from "@erp/core/textbook";
import { expect } from "vitest";
import type { AiCall } from "./ai-intent.ts";

// FAMA-92 `customerLoyaltyPoints` (D1347): the request body and the privacy check of the whole
// outbound context both FA-45 interpret test files share; the server is interpret-http-fixture.ts.
const sample: CustomerLoyaltyPointsInput = fa45CustomerLoyaltyPoints.inputs;

export const customerLoyaltyPointsBody = (input: object = sample, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "customerLoyaltyPoints", input, ...scope },
  teaching: true,
  language: "zh",
});
export const withSample = (change: Record<string, unknown>) =>
  customerLoyaltyPointsBody({ ...sample, ...change });

export const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"', '"numerator"', '"denominator"'];
const inputKeys = (
  "contractPrice goodsStandalonePrice pointsGranted pointValue expectedRedemptionRate " +
  "pointsRedeemed expectedTotalRedemption priorPointsRevenue"
).split(" ");
const resultKeys = (
  "pointsStandalonePrice standaloneTotal goodsAllocated pointsAllocated cumulativeRevenue " +
  "currentRevenue contractLiability ratios claims"
).split(" ");

/** The whole outbound context: five keys, the eight inputs and every level of the whitelist. */
export function expectPrivate(
  context: Record<string, unknown>,
  input: CustomerLoyaltyPointsInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(inputKeys);
  const result = context.result as Record<string, unknown> & {
    claims: Record<string, unknown>;
    ratios: Record<string, unknown>;
  };
  expect(keys(result)).toEqual(resultKeys);
  expect(keys(result.ratios)).toEqual(["goods", "points"]);
  expect(keys(result.claims)).toEqual(["allocation", "redemption"]);
  const values = customerLoyaltyPointsClaimValues;
  expect(values.allocation).toContain(result.claims.allocation);
  expect(values.redemption).toContain(result.claims.redemption);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}
