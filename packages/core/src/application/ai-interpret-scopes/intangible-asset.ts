import {
  calculateIntangibleAsset,
  type IntangibleAssetClaims,
  type IntangibleAssetFigures,
  type IntangibleAssetInput,
  intangibleAssetClaims,
} from "@erp/core/contracts/intangible-asset";
import { intangibleAssetInputSchema } from "@erp/core/contracts/intangible-asset-schema";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-43 `intangibleAsset` (D1129 ④): the only keys sent for this scope. The request's input
 * as it passed the strict schema and the result the server recomputes from it with the page's
 * own function. No project name, company name or code, balance, voucher, ledger or sample id.
 */
export interface IntangibleAssetContext {
  readonly scope: "intangibleAsset";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: IntangibleAssetInput;
  /** The amounts expensed, the amount capitalised, the amortisation table and the impairment. */
  readonly result: IntangibleAssetContextResult;
}

/** The page's figures without its `status` discriminant, which is UI state, not a figure. */
export type IntangibleAssetContextResult = Omit<IntangibleAssetFigures, "status">;

const contextResult = ({ status: _ok, ...figures }: IntangibleAssetFigures) => figures;

/** The input when the shape and every field pass, or undefined. */
function intangibleAssetInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "intangibleAsset") return undefined;
  const parsed = intangibleAssetInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Every amount well-formed, a life of 1–50 years, a month of 1–12, a test within the life. */
export function acceptsIntangibleAsset(input: AiInterpretRequest): boolean {
  return intangibleAssetInputOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readIntangibleAssetContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<IntangibleAssetContext> {
  const input = intangibleAssetInputOf(request);
  const calculated = input && calculateIntangibleAsset(input);
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("intangibleAsset scope expected");
  return {
    scope: "intangibleAsset",
    teaching: request.teaching,
    language: request.language,
    input,
    result: contextResult(calculated),
  };
}

/**
 * What the model is told about this scope; ai-interpret.ts adds the shared rules. Every claim is
 * tied to a field (S59 rule 19, D1129 ⑤): an asset and an impairment to `intangibleAssetClaims`,
 * listed by `intangibleAssetClaimsInstruction` (D1145), a lower amortisation to the loss and
 * `recoverable`.
 */
export const intangibleAssetInstructions = [
  "Interpret FA-22's research and development spending and intangible asset in `context.result`",
  "for a financial accountant, in plain text only. First say whether an intangible asset is",
  "formed and whether it is impaired, only as listed at the end of this instruction; speak",
  "of their effects only when they hold. Research spending and development spending that does",
  "not meet the conditions are expensed (`expensed`); research spending is never capitalised.",
  "The capitalised amount is amortised straight-line from the month it is ready for use",
  "(`startMonth` of year 1, unlike fixed assets, which start the next month) over `lifeYears`,",
  "with no residual value; each year's months are in `years`, split by largest remainder.",
  "`firstYearExpense` is year 1's expense. A test (`impairment`, null when not ticked) writes the",
  "carrying amount down to `recoverable` only when that is lower. When `loss` and `recoverable`",
  "are both above 0, say that from year `impairment.year` + 1 the recoverable amount is",
  "re-spread over the months left, and quote that year's exact amortisation, which is",
  "`years[impairment.year].amortisation`; never call it the amount for each or every later year,",
  "since later years can differ by a short year or by rounding. When `loss` is above 0 and",
  "`recoverable` is 0, say only that later years are not amortised. When `recoverable` is above",
  "`carryingBefore`, say the carrying amount is not raised; when it equals `carryingBefore`, say",
  "there is no impairment, and do not call it higher. An impairment is never reversed and an",
  "intangible asset is never revalued upward. Do not discuss posting. Amounts are decimal strings.",
].join(" ");

const impairmentClaim = ({ tested, impaired }: IntangibleAssetClaims) => {
  if (!tested) return "No impairment test is made: make no claim about impairment.";
  return impaired
    ? "It is impaired by `impairment.loss`."
    : "The impairment test finds no impairment.";
};

/** The asset and impairment claims this result allows, from `intangibleAssetClaims` alone. */
export const intangibleAssetClaimsInstruction = (claims: IntangibleAssetClaims): string =>
  `Claims allowed for this result: ${
    claims.assetRecognised
      ? "An intangible asset of `capitalised` is formed."
      : "No intangible asset is formed."
  } ${impairmentClaim(claims)}`;

/** FAMA-43 (D1129): the registry entry; one row; there is no refusal, only field problems. */
export const intangibleAssetScope = {
  accepts: acceptsIntangibleAsset,
  read: readIntangibleAssetContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
  claims: (context: AiInterpretContext) =>
    context.scope === "intangibleAsset"
      ? intangibleAssetClaimsInstruction(intangibleAssetClaims(context.result))
      : "",
};
