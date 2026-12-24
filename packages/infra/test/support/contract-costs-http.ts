import { type ContractCostsInput, contractCostsClaimValues } from "@erp/core/application";
import { fa47ContractCosts } from "@erp/core/textbook";
import { expect } from "vitest";
import type { AiCall } from "./ai-intent.ts";

// FAMA-96 `contractCosts` (D1361): the request body and the privacy check of the whole outbound
// context both FA-47 interpret test files share; the server is interpret-http-fixture.ts.
const fa47Sample: ContractCostsInput = fa47ContractCosts.inputs;
export const contractCostsBody = (input: object = fa47Sample, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "contractCosts", input, ...scope },
  teaching: true,
  language: "zh",
});
export const withSample = (change: Record<string, unknown>) =>
  contractCostsBody({ ...fa47Sample, ...change });

export const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"', '"expensedAsIncurred"'];
const inputKeys = (
  "incrementalCost otherAcquisitionCost qualifyingFulfilmentCost otherFulfilmentCost " +
  "amortisationMonths elapsedMonths remainingConsideration costsToCome"
).split(" ");
const resultKeys = (
  "costsIncurredToObtain costsIncurredToFulfil expensedToObtain expensedToFulfil assetToObtain " +
  "assetToFulfil monthlyToObtain monthlyToFulfil amortisedToObtain amortisedToFulfil " +
  "carryingToObtain carryingToFulfil carryingTotal considerationLeft costsToComeShown " +
  "difference impairmentLoss carryingAfter claims"
).split(" ");

/** The whole outbound context: five keys, the eight inputs and the 19-key whitelist. */
export function expectPrivate(
  context: Record<string, unknown>,
  input: ContractCostsInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(inputKeys);
  const result = context.result as Record<string, unknown> & { claims: Record<string, unknown> };
  expect(keys(result)).toEqual(resultKeys);
  expect(keys(result.claims)).toEqual(["expedient", "impairment"]);
  const values = contractCostsClaimValues;
  expect(values.expedient).toContain(result.claims.expedient);
  expect(values.impairment).toContain(result.claims.impairment);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}
