import {
  calculateFixedAssetDepreciation,
  type FixedAssetDepreciationContextResult,
  type FixedAssetDepreciationInputs,
  fixedAssetDepreciationContextResult,
} from "@erp/core/contracts/fixed-asset-depreciation";
import { fixedAssetDepreciationInputSchema } from "@erp/core/contracts/fixed-asset-depreciation-schema";
import type { AiInterpretRequest } from "./index.ts";

/**
 * FAMA-38 `fixedAssetDepreciation` (D1086): the only keys sent for this scope. The request's four
 * inputs as they passed the strict schema and the result the server recomputes from them with the
 * page's own function: every method's first year, the selected method's rows 1, 2 and n, its
 * switch and capped years, whether its years are equal, and the first-year entry. FAMA-40 (D1091):
 * with units of production the three units inputs too, no excerpt, and `unitsOfProduction` (the
 * shown rate, the accumulated amounts before and after the period, the period's depreciation, the
 * carrying amount and what remains), the entry being the period's. No company name or code,
 * balance, voucher, ledger, sample id or full schedule.
 */
export interface FixedAssetDepreciationContext {
  readonly scope: "fixedAssetDepreciation";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: FixedAssetDepreciationInputs;
  readonly result: FixedAssetDepreciationContextResult;
}

/** The well-formed inputs with the residual value below the cost, or undefined. */
function depreciationInputsOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "fixedAssetDepreciation") return undefined;
  const parsed = fixedAssetDepreciationInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed and the residual value is below the cost. */
export function acceptsFixedAssetDepreciation(input: AiInterpretRequest): boolean {
  return depreciationInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readFixedAssetDepreciationContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<FixedAssetDepreciationContext> {
  const inputs = depreciationInputsOf(input);
  const calculated = inputs && calculateFixedAssetDepreciation(inputs);
  if (!inputs || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("fixedAssetDepreciation scope expected");
  return {
    scope: "fixedAssetDepreciation",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: fixedAssetDepreciationContextResult(calculated),
  };
}

/**
 * What the model is told about this scope; ai-interpret.ts adds the shared rules. It describes the
 * calculation's own algorithm, one way (S55): cumulative rounding, a declining balance that does
 * not deduct the residual value, and the last years shared evenly.
 */
export const fixedAssetDepreciationInstructions = [
  "Interpret fixed asset depreciation in `context.result` for a financial accountant, in plain",
  "text only. Every method depreciates `depreciableAmount`, the cost less the residual value, in",
  "total; they differ only in how the years share it. `firstYear` holds each method's year 1.",
  "Straight line rounds the running total to the cent, so years may differ by 0.01. Sum of the",
  "years' digits weighs the remaining years over n(n+1)/2 with running totals rounded, so shown",
  "amounts may not fall every year. When `switchYear` is 1 no year is charged at 2 / n and every",
  "year shares the cost less the residual value evenly; otherwise double declining charges the",
  "opening carrying amount times 2 / n without deducting the residual value, never below the",
  "residual value (`cappedYear` is the first year held there, after which it is 0); when",
  "`cappedYear` is null, from `switchYear` the remaining at most two years share the opening",
  "amount less the residual value evenly, so with a long life the last years can jump above",
  "year 1; when it is a year, nothing is left to share after it. Quote only rows in",
  "`scheduleExcerpt`; it holds row 1, row 2 and the last row of `scheduleRows` for `method`,",
  "without repeats, so it has a single row when `scheduleRows` is 1.",
  "Say the years are equal only when `equalYears` is true and `scheduleRows` is above 1; with one",
  "year make no comparison; otherwise make no claim about every year. `entry` debits",
  "administrative expenses and credits accumulated depreciation for year 1; when it is null say",
  "year 1 is 0 so there is no entry.",
  "When `method` is unitsOfProduction, `scheduleExcerpt` is empty and the yearly methods are only",
  "compared: describe `unitsOfProduction`, whose running totals to the prior and to this period",
  "are each round(depreciable amount × units reached / total units) to the cent, the period being",
  "their difference; `unitRateShown` is shown only, never multiplied by the period's units, and",
  "periods with the same units may differ by 0.01. Say the total units are used up only when",
  "`inputs.priorUnits` plus `inputs.periodUnits` equals `inputs.totalUnits`. `entry` is then the",
  "period's; when it is null say the period is 0 so there is no entry.",
  "Never multiply or subtract shown values. Do not discuss impairment, disposal, monthly charges",
  "or posting. Amounts are decimal strings.",
].join(" ");

/** FAMA-38 (D1086): the registry entry; one row; there is no refusal, only field problems. */
export const fixedAssetDepreciationScope = {
  accepts: acceptsFixedAssetDepreciation,
  read: readFixedAssetDepreciationContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
};
