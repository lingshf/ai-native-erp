import {
  calculateDeferredTax,
  type DeferredTaxFigures,
  type DeferredTaxInputs,
  type DeferredTaxResult,
} from "@erp/core/contracts/deferred-tax";
import { deferredTaxInputSchema } from "@erp/core/contracts/deferred-tax-schema";
import { type DeferredTaxSideMovement, deferredTaxMovements } from "../deferred-tax-movements.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-28 `deferredTax` (D1025): the only keys sent for this scope. The request's inputs as they
 * passed the strict schema and the result the server recomputes from them with the page's own
 * function; no company name or code, account balance, voucher, ledger or sample id. A result sent
 * by the page fails the schema.
 */
export interface DeferredTaxContext {
  readonly scope: "deferredTax";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: DeferredTaxInputs;
  readonly result: DeferredTaxResult;
}

/** The well-formed inputs, or undefined; the route has already parsed them the same way (D911). */
function deferredTaxInputsOf({ scope }: AiInterpretRequest): DeferredTaxInputs | undefined {
  if (scope.kind !== "deferredTax") return undefined;
  const parsed = deferredTaxInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed; a repeated item and a tax loss are refused with a 200 (D912). */
export function acceptsDeferredTax(input: AiInterpretRequest): boolean {
  return deferredTaxInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readDeferredTaxContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<DeferredTaxContext> {
  const inputs = deferredTaxInputsOf(input);
  if (!inputs) throw new TypeError("deferredTax scope expected");
  return {
    scope: "deferredTax",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: calculateDeferredTax(inputs),
  };
}

/** The repeated item or the tax loss the model must not be asked about; undefined otherwise. */
export function deferredTaxRefusal(context: AiInterpretContext) {
  if (context.scope !== "deferredTax") return undefined;
  const { result } = context;
  if (result.status === "taxLoss") return [{ path: [], code: "tax_loss" }];
  if (result.status !== "invalid") return undefined;
  return result.issues.map(({ row, field, code }) => ({
    path: row === undefined ? [field ?? "items"] : ["items", String(row - 1), field ?? ""],
    code,
  }));
}

/**
 * What the model is told about this scope; ai-interpret.ts adds the shared rules, and
 * `deferredTaxClaimsInstruction` how this result's expense relates to the tax payable. It states only
 * what the calculation shows (D1025): no tax advice beyond these figures.
 */
export const deferredTaxInstructions = [
  "Interpret the income tax expense and deferred tax in `context.result` for a financial",
  "accountant, in plain text only (balance-sheet liability method, one rate). Each item's",
  "`openingDifference` and `closingDifference` is a signed temporary difference: above zero",
  "taxable (a deferred tax liability), below zero deductible (a deferred tax asset). Quote the",
  "`taxableIncome`, the `currentTax`, the `deferredTax` with its `deferredEffect`, and the",
  "`incomeTaxExpense`; relate the expense to the tax payable only as the claims at the end of",
  "this instruction allow. Permanent differences (non-deductible expenses,",
  "exempt income) change only the current tax. Each balance and the current tax are rounded to",
  "the cent on their own, so never multiply or subtract shown values; quote",
  "`reconciliation.roundingDifference` against `reconciliation.theoreticalExpense` when it is not",
  "zero. Draw no conclusion the figures do not show. Amounts are decimal strings.",
].join(" ");

type DeferredTaxClaimFigures = Pick<
  DeferredTaxFigures,
  "deferredEffect" | "deferredTaxAsset" | "deferredTaxLiability"
>;

const totalPhrases = { rose: "rose by #", fell: "fell by #", unchanged: "was unchanged" } as const;
const totalPhrase = ({ direction, amount }: DeferredTaxSideMovement) =>
  totalPhrases[direction].replace("#", amount);

/** Which way each total moved, in the demo answer's order (FA11-SIGN, D1172). */
function directionsClaim({ deferredEffect, ...figures }: DeferredTaxClaimFigures) {
  const { asset, liability } = deferredTaxMovements(figures);
  const assetTotal = `\`deferredTaxAsset\` total ${totalPhrase(asset)}`;
  const liabilityTotal = `\`deferredTaxLiability\` total ${totalPhrase(liability)}`;
  const [first, second] =
    deferredEffect === "benefit" ? [assetTotal, liabilityTotal] : [liabilityTotal, assetTotal];
  return `The ${first} and the ${second}; say each direction in words with the unsigned amount, do not compare the signed movements, and do not say that no item moved.`;
}

/** A zero net deferred tax: both totals rose or fell by the same amount, said only when they changed. */
function zeroClaim(figures: DeferredTaxClaimFigures) {
  const said =
    "The net deferred tax is zero: say the `incomeTaxExpense` equals the `currentTax`, and do not explain a difference between them.";
  const { asset } = deferredTaxMovements(figures);
  return asset.direction === "unchanged" ? said : `${said} Both totals ${totalPhrase(asset)}.`;
}

/**
 * AUDIT-05 (D1152, FA11-1), FA11-SIGN (D1172): how the expense relates to the tax payable, from
 * the result's own `deferredEffect`, and which way each total moved, never a comparison of the two
 * signed movements. `expense` → the expense is above the tax payable, `benefit` → below, `zero` →
 * equal, with no difference to explain.
 */
export function deferredTaxClaimsInstruction(figures: DeferredTaxClaimFigures): string {
  const relation = { expense: "above", benefit: "below" } as const;
  const { deferredEffect } = figures;
  const claim =
    deferredEffect === "zero"
      ? zeroClaim(figures)
      : `The \`incomeTaxExpense\` is ${relation[deferredEffect]} the \`currentTax\`. ${directionsClaim(figures)}`;
  return `Claims allowed for this result: ${claim}`;
}

/** FAMA-28 (D1025): the registry entry; 1–5 rows held by the schema; repeats and tax loss refused. */
export const deferredTaxScope = {
  accepts: acceptsDeferredTax,
  read: readDeferredTaxContext,
  rows: () => 1,
  maxRows: 1,
  refusal: deferredTaxRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "deferredTax" && context.result.status === "ok"
      ? deferredTaxClaimsInstruction(context.result)
      : "",
};
