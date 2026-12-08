import {
  consolidationAcquisition,
  consolidationEliminationExact,
  hundredths,
} from "./consolidation-elimination-calc.ts";
import {
  type ConsolidationEliminationFigures,
  consolidationShown,
  money,
} from "./consolidation-elimination-figures.ts";

// FAMA-31 (D1046): the consolidation worksheet's adjustments and eliminations (FA-13). A subpath
// export of its own (D814) holding the field rule, the whole-set rules and the pure calculation:
// the page calculates in the browser and the `consolidationElimination` interpret scope recomputes
// on the server with the same code. The wire schema is consolidation-elimination-schema.ts.

export interface ConsolidationEliminationInputs {
  /** The parent's cost of the combination, 0.01–999,999,999.99. */
  readonly cost: string;
  /** Percent, 50.01–100.00. */
  readonly ownershipPercent: string;
  /** The subsidiary's equity on acquisition, equal to its identifiable net assets at fair value. */
  readonly subsidiaryOpeningEquity: string;
  /** Signed; a loss is negative. */
  readonly subsidiaryNetIncome: string;
  readonly subsidiaryDividends: string;
  /** Signed; the parent's own profit, without income from the subsidiary. */
  readonly parentOwnIncome: string;
  /** The parent's sale to the subsidiary. */
  readonly intraSales: string;
  /** The parent's cost of those goods. */
  readonly intraCost: string;
  /** Percent of the goods the subsidiary still holds, 0.00–100.00. */
  readonly unsoldPercent: string;
}
export const consolidationEliminationFields = [
  "cost",
  "ownershipPercent",
  "subsidiaryOpeningEquity",
  "subsidiaryNetIncome",
  "subsidiaryDividends",
  "parentOwnIncome",
  "intraSales",
  "intraCost",
  "unsoldPercent",
] as const;
export type ConsolidationEliminationField = (typeof consolidationEliminationFields)[number];

/** Each field's bounds in hundredths. */
const AMOUNT_MAX = 99_999_999_999n;
const amount = { min: 0n, max: AMOUNT_MAX };
const signed = { min: -AMOUNT_MAX, max: AMOUNT_MAX };
const bounds: Record<
  ConsolidationEliminationField,
  { readonly min: bigint; readonly max: bigint }
> = {
  cost: { min: 1n, max: AMOUNT_MAX },
  ownershipPercent: { min: 5_001n, max: 10_000n },
  subsidiaryOpeningEquity: amount,
  subsidiaryNetIncome: signed,
  subsidiaryDividends: amount,
  parentOwnIncome: signed,
  intraSales: amount,
  intraCost: amount,
  unsoldPercent: { min: 0n, max: 10_000n },
};
/** Any sign, at most two places; the integer part is capped so the bound check stays exact. */
const DECIMAL = /^-?(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/u;

/** The bounds as text, for the page's "too small" and "too large" messages. */
export const consolidationEliminationLimits = (field: ConsolidationEliminationField) => ({
  min: money(bounds[field].min),
  max: money(bounds[field].max),
});

export type ConsolidationFieldCode = "invalid_decimal" | "too_large" | "too_small";
/** D1046's whole-set rules, in the order they are checked. */
export type ConsolidationSetCode =
  | "bargain_purchase"
  | "intra_sale_at_loss"
  | "negative_subsidiary_equity";
export type ConsolidationIssueCode = ConsolidationFieldCode | ConsolidationSetCode;
/** `path` names the field; it is empty for a whole-set rule. */
export interface ConsolidationIssue {
  readonly path: readonly ConsolidationEliminationField[];
  readonly code: ConsolidationIssueCode;
}

/** The problem with one field's text, or undefined when it is well-formed and in range (D900). */
export function consolidationEliminationFieldIssue(
  field: ConsolidationEliminationField,
  value: unknown,
): ConsolidationFieldCode | undefined {
  if (typeof value !== "string" || !DECIMAL.test(value)) return "invalid_decimal";
  const size = hundredths(value);
  if (size < bounds[field].min) return "too_small";
  return size > bounds[field].max ? "too_large" : undefined;
}

/** Every field's problem, in the order of the form. */
export function consolidationEliminationFieldIssues(
  inputs: ConsolidationEliminationInputs,
): ConsolidationIssue[] {
  return consolidationEliminationFields.flatMap((field): ConsolidationIssue[] => {
    const code = consolidationEliminationFieldIssue(field, inputs[field]);
    return code ? [{ path: [field], code }] : [];
  });
}

export interface ConsolidationEliminationInvalid {
  readonly status: "invalid";
  readonly issues: readonly ConsolidationIssue[];
}
export type ConsolidationEliminationResult =
  | ConsolidationEliminationFigures
  | ConsolidationEliminationInvalid;

/** Every whole-set rule the well-formed inputs break, in D1046's order; none stops the others. */
function setIssues(inputs: ConsolidationEliminationInputs): ConsolidationIssue[] {
  const { goodwill } = consolidationAcquisition(inputs);
  const endingEquity =
    hundredths(inputs.subsidiaryOpeningEquity) +
    hundredths(inputs.subsidiaryNetIncome) -
    hundredths(inputs.subsidiaryDividends);
  const broken: [ConsolidationSetCode, boolean][] = [
    ["bargain_purchase", goodwill < 0n],
    ["intra_sale_at_loss", hundredths(inputs.intraCost) > hundredths(inputs.intraSales)],
    ["negative_subsidiary_equity", endingEquity < 0n],
  ];
  return broken.filter(([, fails]) => fails).map(([code]) => ({ path: [], code }));
}

/** FA-13's figures and entries, or the field problems, or every broken whole-set rule. */
export function calculateConsolidationElimination(
  inputs: ConsolidationEliminationInputs,
): ConsolidationEliminationResult {
  const fieldIssues = consolidationEliminationFieldIssues(inputs);
  if (fieldIssues.length) return { status: "invalid", issues: fieldIssues };
  const issues = setIssues(inputs);
  if (issues.length) return { status: "invalid", issues };
  return consolidationShown(consolidationEliminationExact(inputs), {
    netIncome: hundredths(inputs.subsidiaryNetIncome),
    dividends: hundredths(inputs.subsidiaryDividends),
    intraSales: hundredths(inputs.intraSales),
  });
}

export interface ConsolidationAcquisition {
  readonly shareOfNetAssets: string;
  readonly goodwill: string;
  readonly nciAtAcquisition: string;
}
/**
 * S, goodwill and the non-controlling interest at acquisition from the three acquisition fields
 * alone, so the page can show them beside those fields before the rest are valid; undefined while
 * any of the three is invalid or the cost is below S (a bargain purchase, out of scope).
 */
export function consolidationEliminationAcquisition(
  inputs: Pick<
    ConsolidationEliminationInputs,
    "cost" | "ownershipPercent" | "subsidiaryOpeningEquity"
  >,
): ConsolidationAcquisition | undefined {
  const fields = ["cost", "ownershipPercent", "subsidiaryOpeningEquity"] as const;
  if (fields.some((field) => consolidationEliminationFieldIssue(field, inputs[field])))
    return undefined;
  const measured = consolidationAcquisition(inputs);
  if (measured.goodwill < 0n) return undefined;
  return {
    shareOfNetAssets: money(measured.shareOfNetAssets),
    goodwill: money(measured.goodwill),
    nciAtAcquisition: money(measured.nciAtAcquisition),
  };
}

export {
  consolidationAcquisition,
  consolidationEliminationExact,
  consolidationShares,
  hundredths,
} from "./consolidation-elimination-calc.ts";
export type {
  ConsolidationAcquisitionCents,
  ExactConsolidationElimination,
  ExactConsolidationShares,
} from "./consolidation-elimination-calc.ts";
export {
  consolidationAccounts,
  consolidationSteps,
  money,
} from "./consolidation-elimination-figures.ts";
export type {
  ConsolidationAccount,
  ConsolidationEliminationFigures,
  ConsolidationEntry,
  ConsolidationLine,
  ConsolidationSide,
  ConsolidationStep,
} from "./consolidation-elimination-figures.ts";
