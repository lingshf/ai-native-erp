// FAMA-11 (D902): the indirect method reconciles the month's net income to operating cash flow.
// Every amount is a net credit (credit − debit). Proof of the identity: a voucher without cash nets
// to zero, so its non-operating lines are added back; a voucher with cash leaves exactly its
// operating lines, which is the direct-method amount whenever the voucher is classified. The
// difference therefore equals the operating lines of the unclassified vouchers and nothing else.
import type { CashFlowLine } from "./cash-flow.ts";
import { reportGroups, type CashFlowClass, type ReportGroup } from "./master-data.ts";
import { reportMinor, sum } from "./report-measures.ts";
import type { ReportRow, TrialStage } from "./reports.ts";

/** Post-closing reconciles on the adjusted stage: closing journals are not cash flows. */
export type IndirectBasisStage = Exclude<TrialStage, "postClosing">;
export interface IndirectBasis {
  readonly stage: IndirectBasisStage;
  /** The basis stage's rows; their debit and credit never include closing journals. */
  readonly rows: readonly ReportRow[];
  /** The basis stage's posted vouchers without a cash line, summed per account. */
  readonly nonCashLines: readonly CashFlowLine[];
}
export interface WorkingCapitalChange {
  readonly reportGroup: ReportGroup;
  readonly change: number;
}
export interface IndirectCashFlow {
  readonly basisStage: IndirectBasisStage;
  readonly netIncome: number;
  readonly nonOperatingPnl: number;
  readonly nonCashAdjustments: number;
  readonly workingCapital: WorkingCapitalChange[];
  readonly operating: number;
  readonly directOperating: number;
  readonly difference: number;
}
type ClassOf = (account: string) => CashFlowClass | "cash";

const netCredit = (line: { readonly debit: number; readonly credit: number }) =>
  reportMinor(line.credit - line.debit);
const isProfitOrLoss = (row: ReportRow) => row.category === "REVENUE" || row.category === "EXPENSE";
const isNonOperating = (cashFlowClass: CashFlowClass | "cash") =>
  cashFlowClass === "investing" || cashFlowClass === "financing";
const balanceSheetGroups: readonly ReportGroup[] = [
  ...reportGroups.ASSET,
  ...reportGroups.LIABILITY,
  ...reportGroups.EQUITY,
];

/** Operating balance-sheet accounts with activity this month, summed per report group in order. */
export function workingCapitalChanges(
  rows: readonly ReportRow[],
  classOf: ClassOf,
): WorkingCapitalChange[] {
  const active = rows.filter(
    (row) =>
      !isProfitOrLoss(row) &&
      classOf(row.code) === "operating" &&
      (row.debit !== 0 || row.credit !== 0),
  );
  return balanceSheetGroups.flatMap((reportGroup) => {
    const members = active.filter((row) => row.reportGroup === reportGroup);
    return members.length === 0 ? [] : [{ reportGroup, change: sum(members.map(netCredit)) }];
  });
}

export function buildIndirectCashFlow(
  basis: IndirectBasis,
  classOf: ClassOf,
  netIncome: number,
  directOperating: number,
): IndirectCashFlow {
  const nonOperatingPnl = sum(
    basis.rows
      .filter((row) => isProfitOrLoss(row) && isNonOperating(classOf(row.code)))
      .map(netCredit),
  );
  const nonCashAdjustments = sum(
    basis.nonCashLines.filter((line) => isNonOperating(classOf(line.account))).map(netCredit),
  );
  const workingCapital = workingCapitalChanges(basis.rows, classOf);
  const operating = sum([
    netIncome,
    -nonOperatingPnl,
    nonCashAdjustments,
    ...workingCapital.map((row) => row.change),
  ]);
  return {
    basisStage: basis.stage,
    netIncome,
    nonOperatingPnl,
    nonCashAdjustments,
    workingCapital,
    operating,
    directOperating,
    difference: reportMinor(operating - directOperating),
  };
}
