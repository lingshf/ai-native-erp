import {
  calculateLeaseLiability,
  type LeaseLiabilityContextResult,
  type LeaseLiabilityInputs,
  leaseLiabilityContextResult,
} from "@erp/core/contracts/lease-liability";
import { leaseLiabilityInputSchema } from "@erp/core/contracts/lease-liability-schema";
import type { AiInterpretRequest } from "./index.ts";

/**
 * FAMA-32 `leaseLiability` (D1047): the only keys sent for this scope. The request's inputs as
 * they passed the strict schema and the result the server recomputes from them with the page's own
 * function, its schedule cut to row 1, row 2 and the last row; no company name or code, account balance,
 * voucher, ledger or sample id. A result sent by the page fails the schema.
 */
export interface LeaseLiabilityContext {
  readonly scope: "leaseLiability";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: LeaseLiabilityInputs;
  readonly result: LeaseLiabilityContextResult;
}

/** The well-formed inputs, or undefined; the route has already parsed them the same way (D911). */
function leaseLiabilityInputsOf({ scope }: AiInterpretRequest): LeaseLiabilityInputs | undefined {
  if (scope.kind !== "leaseLiability") return undefined;
  const parsed = leaseLiabilityInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed; there is no whole-set rule, so nothing is refused with a 200. */
export function acceptsLeaseLiability(input: AiInterpretRequest): boolean {
  return leaseLiabilityInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readLeaseLiabilityContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<LeaseLiabilityContext> {
  const inputs = leaseLiabilityInputsOf(input);
  const calculated = inputs && calculateLeaseLiability(inputs);
  if (!inputs || calculated?.status !== "ok") throw new TypeError("leaseLiability scope expected");
  return {
    scope: "leaseLiability",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: leaseLiabilityContextResult(calculated),
  };
}

/**
 * What the model is told about this scope; ai-interpret.ts adds the shared rules. It states only
 * what the calculation shows (D1047): no judgement on exemptions, depreciation or posting.
 */
export const leaseLiabilityInstructions = [
  "Interpret the lessee's lease in `context.result` for a financial accountant, in plain text",
  "only. Quote `leaseLiability` as the present value of the payments not yet paid at the period",
  "rate, and `rightOfUseAsset` as that liability plus `paidAtCommencement` and the initial direct",
  "costs. When `scheduleRows` is 0 no payment is left unpaid: say so and do not discuss interest.",
  "Otherwise walk through `scheduleExcerpt`: it holds row 1, row 2 and the last row of",
  "`scheduleRows`, without repeats, so it has a single row when `scheduleRows` is 1. Each",
  "closing balance is the present value of the remaining payments rounded to the cent, and each",
  "interest is closing minus opening plus payment, so the last row needs no balancing figure.",
  "Quote `totalInterest` and the `entries` in order. Never multiply or subtract shown values. Do",
  "not judge short-term or low-value exemptions, depreciation or posting. Amounts are decimal",
  "strings.",
].join(" ");

/** FAMA-32 (D1047): the registry entry; one row; nothing is refused. */
export const leaseLiabilityScope = {
  accepts: acceptsLeaseLiability,
  read: readLeaseLiabilityContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
};
