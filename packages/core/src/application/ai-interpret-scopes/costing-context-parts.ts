import type {
  ActivityPostingFigures,
  ProcessCostingMethod,
  ProcessPostingFigures,
} from "@erp/core/contracts/costing-posting";
import type { JobCostingFigures } from "@erp/core/contracts/job-costing";
import type { Account } from "@erp/core/domain";
import type {
  ActivityCostingPostingContext,
  CostingPostingAmounts,
  CostingPostingContextLine,
  JobCostingPostingContext,
  ProcessCostingPostingContext,
} from "./costing-posting.ts";

// AI-22 (D1067 ②): what `costingPosting` (a preview) and `costingRun` (a recorded run) send alike,
// built by the same two functions so the two scopes cannot drift apart.

/** A journal line by its account code and decimal amounts, one of which is zero. */
export interface CostingAmountsLine {
  readonly account: string;
  readonly debit: string;
  readonly credit: string;
}
/** A source type's figures and its one non-monetary key (job count or method). */
export type CostingSourceFigures =
  | {
      readonly sourceType: "jobCosting";
      readonly jobCount: number;
      readonly figures: JobCostingFigures;
    }
  | {
      readonly sourceType: "processCosting";
      readonly method: ProcessCostingMethod;
      readonly figures: ProcessPostingFigures;
    }
  | { readonly sourceType: "activityCosting"; readonly figures: ActivityPostingFigures };

type Body<Context> = Omit<Context, "scope" | "teaching" | "language" | "currency">;
export type CostingContextBody =
  | Body<JobCostingPostingContext>
  | Body<ProcessCostingPostingContext>
  | Body<ActivityCostingPostingContext>;

/** Each line's side, amount and account category, in the journal's order. */
export function costingContextLines(
  lines: readonly CostingAmountsLine[],
  accounts: ReadonlyMap<string, Pick<Account, "category">>,
): CostingPostingContextLine[] {
  return lines.map((line) => {
    const debit = Number(line.debit) > 0;
    return {
      side: debit ? "debit" : "credit",
      amount: debit ? line.debit : line.credit,
      category: accounts.get(line.account)?.category ?? "",
    };
  });
}

function jobAmounts(figures: JobCostingFigures): CostingPostingAmounts {
  return {
    directMaterials: figures.totals.directMaterials,
    directLabour: figures.totals.directLabour,
    appliedOverhead: figures.totals.appliedOverhead,
    actualOverhead: figures.actualOverhead,
    overheadDifference: figures.overheadDifference,
    differenceEffect: figures.differenceEffect,
    workInProcess: figures.workInProcess,
    finishedGoods: figures.finishedGoods,
    costOfGoodsSold: figures.costOfGoodsSold,
    adjustedCostOfGoodsSold: figures.adjustedCostOfGoodsSold,
  };
}

/** The keys after the shared four, in the order `costingPosting` has always sent them. */
export function costingContextBody(
  source: CostingSourceFigures,
  period: string,
  lines: readonly CostingPostingContextLine[],
): CostingContextBody {
  if (source.sourceType === "activityCosting") {
    const { totalCost, allocatedShown, roundingAdjustment } = source.figures;
    const amounts = { totalCost, allocatedShown, roundingAdjustment };
    return { sourceType: "activityCosting", period, amounts, lines };
  }
  if (source.sourceType === "processCosting") {
    const { method, figures: amounts } = source;
    return { sourceType: "processCosting", period, method, amounts, lines };
  }
  const { jobCount } = source;
  return { sourceType: "jobCosting", period, jobCount, amounts: jobAmounts(source.figures), lines };
}
