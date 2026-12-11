import {
  calculateRevenueRecognition,
  type RevenueRecognitionFigures,
  type RevenueRecognitionClaims,
  type RevenueRecognitionInput,
  revenueRecognitionClaims,
} from "@erp/core/contracts/revenue-recognition";
import { revenueRecognitionInputSchema } from "@erp/core/contracts/revenue-recognition-schema";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-41 `revenueRecognition` (D1103): the only keys sent for this scope. The request's input as
 * it passed the strict schema and the result the server recomputes from it with the page's own
 * function. No obligation name, company name or code, balance, voucher, ledger or sample id.
 */
export interface RevenueRecognitionContext {
  readonly scope: "revenueRecognition";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: RevenueRecognitionInput;
  /** The allocation, the revenue recognised, the gap to what was received and its side. */
  readonly result: RevenueRecognitionContextResult;
}

/** The page's figures without its `status` discriminant, which is UI state, not a figure. */
export type RevenueRecognitionContextResult = Omit<RevenueRecognitionFigures, "status">;

const contextResult = ({ status: _ok, ...figures }: RevenueRecognitionFigures) => figures;

/** The input when every field passes, or undefined. */
function revenueRecognitionInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "revenueRecognition") return undefined;
  const parsed = revenueRecognitionInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** One to five obligations, every amount and progress well-formed and applicable to its method. */
export function acceptsRevenueRecognition(input: AiInterpretRequest): boolean {
  return revenueRecognitionInputOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readRevenueRecognitionContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<RevenueRecognitionContext> {
  const input = revenueRecognitionInputOf(request);
  const calculated = input && calculateRevenueRecognition(input);
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("revenueRecognition scope expected");
  return {
    scope: "revenueRecognition",
    teaching: request.teaching,
    language: request.language,
    input,
    result: contextResult(calculated),
  };
}

/**
 * What the model is told about this scope; ai-interpret.ts adds the shared rules. Every claim is
 * tied to a field (S57 rule 7): the discount and the premium to `revenueRecognitionClaims`, listed
 * by `revenueRecognitionClaimsInstruction` (D1145), an
 * obligation fully recognised to its own two amounts, the contract balance to `gapSide` and
 * always together with `assumption`.
 */
export const revenueRecognitionInstructions = [
  "Interpret the five steps of revenue recognition in `context.result` for a financial",
  "accountant, in plain text only. `transactionPrice` is allocated to the obligations in",
  "proportion to their stand-alone selling prices (`ssp`) by largest remainder, so the",
  "`allocated` amounts sum to it. A `point` obligation recognises all of `allocated` when",
  "`satisfied` and nothing otherwise; an `over` obligation recognises `allocated` × `progressBp`",
  "/ 10000, rounded once. Speak of a discount or of the price exceeding the stand-alone total",
  "only as listed at the end of this instruction. Say an obligation's revenue is fully recognised only when its `recognised` equals",
  "its `allocated` and is above 0. Quote progress as progress; never restate it as the share of",
  "revenue recognised. Never say the price is allocated evenly. `gap` is only `received` less",
  "`recognisedTotal`. Only under `assumption` (no consideration due but unpaid at the period end)",
  "may it be called a balance, and whenever you do, state that assumption: when `gapSide` is",
  "`receivedExceeds` it is a contract liability; when `recognisedExceeds` it is a contract asset",
  "or a receivable, depending on whether the right to consideration is unconditional except for",
  "the passage of time; when `equal`, say only that received and recognised are equal, never that",
  "there is no contract balance, no contract liability or no receivable. Do not estimate variable",
  "consideration and do not discuss posting. Amounts are decimal strings.",
].join(" ");

const pricingClaims = {
  discount:
    "The stand-alone total exceeds the price by `discount`: say this discount is shared in proportion to the stand-alone prices.",
  premium:
    "The transaction price exceeds the stand-alone total: say the excess is shared in proportion to the stand-alone prices.",
  none: "The price equals the stand-alone total: mention neither a discount nor an excess.",
} as const;

/** The pricing claim this result allows, from `revenueRecognitionClaims(...).pricing` alone. */
export const revenueRecognitionClaimsInstruction = (claims: RevenueRecognitionClaims): string =>
  `Claims allowed for this result: ${pricingClaims[claims.pricing]}`;

/** FAMA-41 (D1103): the registry entry; one row; there is no refusal, only field problems. */
export const revenueRecognitionScope = {
  accepts: acceptsRevenueRecognition,
  read: readRevenueRecognitionContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
  claims: (context: AiInterpretContext) =>
    context.scope === "revenueRecognition"
      ? revenueRecognitionClaimsInstruction(revenueRecognitionClaims(context.result))
      : "",
};
