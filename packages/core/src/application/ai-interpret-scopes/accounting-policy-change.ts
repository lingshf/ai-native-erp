import {
  type AccountingPolicyChangeContextResult,
  type AccountingPolicyChangeInput,
  accountingPolicyChangeClaimFigures,
  accountingPolicyChangeClaimText,
  accountingPolicyChangeContextResult,
  accountingPolicyChangeFieldText,
  accountingPolicyChangeInputSchema,
  accountingPolicyChangeTeaching,
  calculateAccountingPolicyChange,
} from "../accounting-policy-change.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-69 `accountingPolicyChange` (D1271): the only keys sent for this scope. The request's
 * input as it passed the strict schema and the whitelisted result the server recomputes from it
 * with the page's own function, its `claims` included. With no whole-set rule there is nothing
 * to refuse.
 */
export interface AccountingPolicyChangeContext {
  readonly scope: "accountingPolicyChange";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: AccountingPolicyChangeInput;
  readonly result: AccountingPolicyChangeContextResult;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function accountingPolicyChangeInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "accountingPolicyChange") return undefined;
  const parsed = accountingPolicyChangeInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the six inputs, every field rule met. */
export function acceptsAccountingPolicyChange(request: AiInterpretRequest): boolean {
  return accountingPolicyChangeInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1271). */
export async function readAccountingPolicyChangeContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<AccountingPolicyChangeContext> {
  const input = accountingPolicyChangeInputOf(request);
  const calculated = input ? calculateAccountingPolicyChange(input) : undefined;
  if (!input || calculated?.status !== "calculated")
    throw new TypeError("accountingPolicyChange scope expected");
  return {
    scope: "accountingPolicyChange",
    teaching: request.teaching,
    language: request.language,
    input,
    result: accountingPolicyChangeContextResult(calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `accountingPolicyChangeClaimsInstruction` the claims this result allows.
 */
export const accountingPolicyChangeInstructions = [
  "Interpret FA-36's change in accounting policy (CAS 28) in `context.result` for an",
  "accountant, in plain text only. From the start of this year one accounting policy changed.",
  "`input.earlierDifference`, `input.priorDifference` and `input.currentDifference` are the",
  "profit before tax differences (new policy minus old) of the years before last year, of last",
  "year and of this year; positive means the new policy gives more profit. `input.practicable`",
  "says whether the cumulative effect is practicably determinable: if yes the change is applied",
  "retrospectively, adjusting this year's opening retained earnings and the comparatives; if no",
  "it is applied prospectively, no cumulative effect is computed and opening retained earnings",
  "are not adjusted. `taxRate` and `reserveRate` are percentages. `result.earlierTaxEffect` and",
  "`priorTaxEffect` are the tax effects of the two earlier periods, `priorOpeningAdjustment` and",
  "`priorNetProfitAdjustment` their after-tax effects, `cumulativeEffect` their total; these",
  "five are null when applied prospectively. `surplusReserveAdjustment` and",
  "`retainedEarningsAdjustment` split the cumulative effect at the reserve rate and are zero",
  "when applied prospectively. `currentTaxEffect` and `currentNetProfitEffect` are this year's",
  "tax expense and net profit effects. All are signed; amounts are yuan. Answer in this order",
  "(D1271): the facts (the three differences and the two rates); the claims listed at the end",
  "of this instruction; for a retrospective application the two earlier tax effects; then the",
  "principles. Say each amount once. Say only those claims. Never mention prior-period errors,",
  "retrospective restatement or the prior-year P&L adjustment account; never discuss changes in",
  "accounting estimates, splitting the tax effect between tax payable and deferred tax, the",
  "cash flow statement, disclosures in the notes, restated comparative line items, whether the",
  "new policy is better or the conditions for the fair value model. When applied prospectively",
  "never quote a cumulative effect or say opening retained earnings rise or fall; when applied",
  "retrospectively never say the earlier differences are not carried back. Do not discuss",
  "posting. Figures are decimal strings.",
  ...accountingPolicyChangeTeaching("en"),
].join(" ");

/** The claims this result allows: the claim words for `result.claims`, in the answer's order. */
export function accountingPolicyChangeClaimsInstruction(context: AccountingPolicyChangeContext) {
  const { input, result } = context;
  const currentDifference = accountingPolicyChangeFieldText(
    "currentDifference",
    input.currentDifference,
  );
  const figures = accountingPolicyChangeClaimFigures({ ...result, currentDifference });
  const text = accountingPolicyChangeClaimText("en", result.claims, figures);
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-69 (D1271): the registry entry; one row; nothing is refused. */
export const accountingPolicyChangeScope = {
  accepts: acceptsAccountingPolicyChange,
  read: readAccountingPolicyChangeContext,
  rows: () => 1,
  maxRows: 1,
  claims: (context: AiInterpretContext) =>
    context.scope === "accountingPolicyChange"
      ? accountingPolicyChangeClaimsInstruction(context)
      : "",
};
