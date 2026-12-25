import {
  type SignificantFinancingInput,
  significantFinancingClaimValues,
} from "@erp/core/application";
import { fa48SignificantFinancing } from "@erp/core/textbook";
import { expect } from "vitest";
import type { AiCall } from "./ai-intent.ts";
import { sfcInput } from "./demo-answer-cases-significant-financing.ts";

// FAMA-98 `significantFinancing` (D1364): the request body and the privacy check of the whole
// outbound context both FA-48 interpret test files share; the server is interpret-http-fixture.ts.
export const fa48Sample = sfcInput(fa48SignificantFinancing.inputs);
export const significantFinancingBody = (input: object = fa48Sample, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "significantFinancing", input, ...scope },
  teaching: true,
  language: "zh",
});
export const withSample = (change: Record<string, unknown>) =>
  significantFinancingBody({ ...fa48Sample, ...change });

export const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation: the yearly rows never leave. */
const unsent = ['"status"', '"issues"', '"sample"', '"schedule"', '"opening"', '"closing"'];
const inputKeys = ["timing", "consideration", "years", "discountRate"];
const resultKeys = (
  "transactionPrice financingComponent firstYearInterest firstYearClosing lastYearInterest " +
  "lastYearClosing claims"
).split(" ");

/** The whole outbound context: five keys, the four inputs and the 7-key whitelist. */
export function expectPrivate(
  context: Record<string, unknown>,
  input: SignificantFinancingInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(inputKeys);
  const result = context.result as Record<string, unknown> & { claims: Record<string, unknown> };
  expect(keys(result)).toEqual(resultKeys);
  expect(keys(result.claims)).toEqual(["expedient", "price"]);
  const values = significantFinancingClaimValues;
  expect(values.expedient).toContain(result.claims.expedient);
  expect(values.price).toContain(result.claims.price);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}
