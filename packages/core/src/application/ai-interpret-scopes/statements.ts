import {
  DomainError,
  type CashFlowClass,
  type IndirectCashFlow,
  type TrialStage,
} from "@erp/core/domain";
import { financialRatios } from "@erp/core/contracts/financial-ratios";
import {
  type FinancialRatiosContext,
  financialRatiosContext,
} from "@erp/core/contracts/financial-ratios-context";
import type { MasterDataRepository } from "../master-data.ts";
import { stageProfit, stageReport } from "../reports.ts";
import type { AiInterpretRequest } from "./index.ts";

/**
 * AI-04 `statements` (D832 §2.1 AI-04 row, D852): the only keys sent for this scope. Amounts are
 * integer minor units of the company currency. Never account rows, journals or parties. FAMA-04
 * (D843) adds the three cash flow classes' inflow and outflow totals and the unclassified count only.
 * FAMA-11 (D902) adds the indirect reconciliation: its parts and the working capital change per
 * report group, never per account. FAMA-14 (D922) adds the 11 ratios and the DuPont block as
 * display strings, recomputed here from the same groups; null in the post-closing stage.
 */
export interface StatementsContext {
  readonly scope: "statements";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly company: {
    readonly code: string;
    readonly name: string;
    readonly currency: string;
    readonly scale: number;
  };
  readonly month: string;
  /** Null when the ledger has no period for the month before. */
  readonly previousMonth: string | null;
  readonly stage: TrialStage;
  readonly groups: readonly {
    readonly reportGroup: string;
    readonly opening: number;
    readonly activity: number;
    readonly closing: number;
  }[];
  readonly profit: { readonly month: number; readonly previousMonth: number | null };
  readonly cashFlow: {
    readonly operating: CashFlowTotals;
    readonly investing: CashFlowTotals;
    readonly financing: CashFlowTotals;
    readonly unclassifiedCount: number;
    readonly indirect: IndirectCashFlow;
  };
  readonly ratios: FinancialRatiosContext | null;
}
type CashFlowTotals = { readonly inflow: number; readonly outflow: number };

export function monthBefore(month: string): string {
  const [year, number] = month.split("-").map(Number) as [number, number];
  const [y, m] = number === 1 ? [year - 1, 12] : [year, number - 1];
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}`;
}

function indirectContext(indirect: IndirectCashFlow): IndirectCashFlow {
  const { basisStage, netIncome, nonOperatingPnl, nonCashAdjustments, workingCapital } = indirect;
  return {
    basisStage,
    netIncome,
    nonOperatingPnl,
    nonCashAdjustments,
    workingCapital: workingCapital.map(({ reportGroup, change }) => ({ reportGroup, change })),
    operating: indirect.operating,
    directOperating: indirect.directOperating,
    difference: indirect.difference,
  };
}

export async function readStatementsContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<StatementsContext> {
  if (input.scope.kind !== "statements") throw new DomainError("INVALID_INPUT");
  const { stage } = input.scope;
  const owner = await repo.company(input.company);
  if (!owner || !(await repo.period(input.company, input.month)))
    throw new DomainError("NOT_FOUND");
  const report = await stageReport(repo, owner, input.month, stage);
  const before = monthBefore(input.month);
  const previousProfit = (await repo.period(input.company, before))
    ? await stageProfit(repo, owner, before, stage)
    : null;
  return {
    scope: "statements",
    teaching: input.teaching,
    language: input.language,
    company: { code: owner.code, name: owner.name, currency: owner.currency, scale: owner.scale },
    month: input.month,
    previousMonth: previousProfit === null ? null : before,
    stage,
    groups: report.groups.map(({ reportGroup, opening, activity, closing }) => ({
      reportGroup,
      opening,
      activity,
      closing,
    })),
    profit: {
      month: report.income.month.profit,
      previousMonth: previousProfit,
    },
    cashFlow: {
      ...(Object.fromEntries(
        report.cashFlow.classes.map(({ cashFlowClass, inflow, outflow }) => [
          cashFlowClass,
          { inflow, outflow },
        ]),
      ) as Record<CashFlowClass, CashFlowTotals>),
      unclassifiedCount: report.cashFlow.unclassified.count,
      indirect: indirectContext(report.cashFlow.indirect),
    },
    ratios:
      stage === "postClosing"
        ? null
        : financialRatiosContext(
            financialRatios({
              groups: report.groups,
              revenue: report.income.month.revenue,
              profit: report.income.month.profit,
              scale: owner.scale,
            }),
          ),
  };
}
