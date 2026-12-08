import {
  type CostingPostingIssue,
  type CostingRole,
  costingRoles,
} from "@erp/core/contracts/costing-posting";
import type { ExactJobCosting } from "@erp/core/contracts/job-costing";

// GL-COST-01 §2: the one rule turning a job costing result into journal lines, in cents.

export interface CostingAmountLine {
  readonly role: CostingRole;
  readonly debit: bigint;
  readonly credit: bigint;
}

const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);

/** All six lines in the fixed order; only cost of goods sold can turn to the credit side. */
function allLines(exact: ExactJobCosting): readonly CostingAmountLine[] {
  const cogs = exact.adjustedCostOfGoodsSold;
  const amounts: Record<CostingRole, readonly [bigint, bigint]> = {
    workInProcess: [exact.workInProcess, 0n],
    finishedGoods: [exact.finishedGoods, 0n],
    costOfGoodsSold: cogs < 0n ? [0n, -cogs] : [cogs, 0n],
    rawMaterials: [0n, exact.totals.directMaterials],
    labour: [0n, exact.totals.directLabour],
    overhead: [0n, exact.actualOverhead],
  };
  return costingRoles.map((role) => ({ role, debit: amounts[role][0], credit: amounts[role][1] }));
}

/** Roles whose line, or (for the debit lines) whose side's total, passes MAX_SAFE_INTEGER cents. */
function oversizedRoles(lines: readonly CostingAmountLine[]): CostingRole[] {
  const debitTotal = lines.reduce((sum, line) => sum + line.debit, 0n);
  return lines
    .filter(
      (line) =>
        line.debit > MAX_SAFE ||
        line.credit > MAX_SAFE ||
        (debitTotal > MAX_SAFE && line.debit > 0n),
    )
    .map((line) => line.role);
}

/** The non-zero lines, or why there is nothing safe to post (checked before any planning). */
export function costingLines(
  exact: ExactJobCosting,
): { readonly lines: readonly CostingAmountLine[] } | { readonly issue: CostingPostingIssue } {
  const lines = allLines(exact);
  const roles = oversizedRoles(lines);
  if (roles.length) return { issue: { path: "lines", code: "amount_too_large", roles } };
  const posted = lines.filter((line) => line.debit > 0n || line.credit > 0n);
  return posted.length ? { lines: posted } : { issue: { path: "lines", code: "nothing_to_post" } };
}
