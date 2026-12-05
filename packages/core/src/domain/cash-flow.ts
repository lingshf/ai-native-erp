// FAMA-04 (D843): the direct-method cash flow statement, classified only where a voucher's class is
// unambiguous; anything else is listed for the user to split, never guessed.
import { DomainError } from "./index.ts";
import { buildIndirectCashFlow, type IndirectBasis } from "./cash-flow-indirect.ts";
import { cashFlowClasses, type CashFlowClass, type ReportGroup } from "./master-data.ts";
import { reportMinor } from "./report-measures.ts";
import { reportCheck, type ReportRow } from "./reports.ts";

/** One account's summed lines inside one posted voucher that touches cash. */
export interface CashFlowLine {
  readonly account: string;
  readonly debit: number;
  readonly credit: number;
}
export interface CashFlowVoucher {
  readonly entryId: string;
  readonly sourceRef: string;
  readonly date: string;
  readonly lines: readonly CashFlowLine[];
}
export interface CashFlowClassTotal {
  readonly cashFlowClass: CashFlowClass;
  readonly inflow: number;
  readonly outflow: number;
  readonly net: number;
}
export interface UnclassifiedVoucher {
  readonly entryId: string;
  readonly sourceRef: string;
  readonly date: string;
  readonly cashNet: number;
}
/** Only the first vouchers are listed; the count and cash net always cover all of them. */
export const UNCLASSIFIED_LIST_LIMIT = 100;

const financingGroups: readonly ReportGroup[] = ["capital", "otherEquity", "retainedEarnings"];
export function defaultCashFlowClass(reportGroup: ReportGroup): CashFlowClass | "cash" {
  if (reportGroup === "cash") return "cash";
  if (reportGroup === "fixedAssets") return "investing";
  return financingGroups.includes(reportGroup) ? "financing" : "operating";
}

type Flow = {
  readonly cashFlowClass: CashFlowClass;
  readonly inflow: number;
  readonly outflow: number;
};
type Classified = { readonly flows: readonly Flow[] } | { readonly cashNet: number };

/** The D843 four-step rule; the first step that matches decides. */
export function classifyVoucher(
  lines: readonly CashFlowLine[],
  classOf: (account: string) => CashFlowClass | "cash",
): Classified {
  const cash = lines.filter((line) => classOf(line.account) === "cash");
  const other = lines.filter((line) => classOf(line.account) !== "cash");
  if (other.length === 0) return { flows: [] };
  const debitOnly = (rows: readonly CashFlowLine[]) => rows.every((line) => line.credit === 0);
  const creditOnly = (rows: readonly CashFlowLine[]) => rows.every((line) => line.debit === 0);
  const classed = (line: CashFlowLine) => classOf(line.account) as CashFlowClass;
  // One-way: every non-cash amount passed through cash, so each line counts gross, never netted.
  if (debitOnly(cash) && creditOnly(other))
    return { flows: other.map((line) => flow(classed(line), line.credit, 0)) };
  if (creditOnly(cash) && debitOnly(other))
    return { flows: other.map((line) => flow(classed(line), 0, line.debit)) };
  const cashNet = reportMinor(cash.reduce((sum, line) => sum + line.debit - line.credit, 0));
  const classes = new Set(other.map(classed));
  if (classes.size > 1) return { cashNet };
  const [cashFlowClass] = classes;
  return { flows: [flow(cashFlowClass, Math.max(cashNet, 0), Math.max(-cashNet, 0))] };
}
const flow = (cashFlowClass: CashFlowClass, inflow: number, outflow: number): Flow => ({
  cashFlowClass,
  inflow,
  outflow,
});

/** Cash Flow Class per account: its own setting, else its report group's default (D843). */
export function cashFlowClassOf(rows: readonly ReportRow[]) {
  const accounts = new Map(rows.map((row) => [row.code, row]));
  return (code: string): CashFlowClass | "cash" => {
    const account = accounts.get(code);
    if (!account) throw new DomainError("INVALID_INPUT");
    return account.cashFlowClass ?? defaultCashFlowClass(account.reportGroup);
  };
}

/** Cash opening and closing come from the stage's `cash` rows, so the check ties to the balance sheet. */
export function buildCashFlow(rows: readonly ReportRow[], vouchers: readonly CashFlowVoucher[]) {
  const classOf = cashFlowClassOf(rows);
  const totals = Object.fromEntries(
    cashFlowClasses.map((name) => [name, { inflow: 0, outflow: 0 }]),
  ) as Record<CashFlowClass, { inflow: number; outflow: number }>;
  const unclassified: UnclassifiedVoucher[] = [];
  let unclassifiedNet = 0;
  for (const voucher of vouchers) {
    const result = classifyVoucher(voucher.lines, classOf);
    if ("cashNet" in result) {
      unclassifiedNet = reportMinor(unclassifiedNet + result.cashNet);
      const { entryId, sourceRef, date } = voucher;
      unclassified.push({ entryId, sourceRef, date, cashNet: result.cashNet });
      continue;
    }
    for (const flow of result.flows) {
      const total = totals[flow.cashFlowClass];
      total.inflow = reportMinor(total.inflow + flow.inflow);
      total.outflow = reportMinor(total.outflow + flow.outflow);
    }
  }
  const classes: CashFlowClassTotal[] = cashFlowClasses.map((cashFlowClass) => {
    const { inflow, outflow } = totals[cashFlowClass];
    return { cashFlowClass, inflow, outflow, net: reportMinor(inflow - outflow) };
  });
  const cashRows = rows.filter((row) => row.reportGroup === "cash");
  const opening = reportMinor(cashRows.reduce((sum, row) => sum + row.opening, 0));
  const closing = reportMinor(cashRows.reduce((sum, row) => sum + row.closing, 0));
  return {
    classes,
    opening,
    closing,
    change: reportMinor(closing - opening),
    unclassified: {
      count: unclassified.length,
      cashNet: unclassifiedNet,
      items: unclassified.slice(0, UNCLASSIFIED_LIST_LIMIT),
    },
  };
}
export type CashFlowReport = ReturnType<typeof buildCashFlow>;

/** Passes only when the classes and unclassified cash tie to the cash change and nothing is unclassified. */
export function cashFlowCheck(cashFlow: CashFlowReport) {
  const classified = cashFlow.classes.reduce((sum, total) => sum + total.net, 0);
  const check = reportCheck(
    "cashFlow",
    reportMinor(classified + cashFlow.unclassified.cashNet),
    cashFlow.change,
  );
  return { ...check, pass: check.pass && cashFlow.unclassified.count === 0 };
}

/** Adds the cash flow section, its FAMA-11 indirect supplement and its check to a stage report. */
export function withCashFlow<
  T extends {
    income: { month: { profit: number } };
    reconciliation: { checks: readonly ReturnType<typeof reportCheck>[] };
  },
>(
  report: T,
  rows: readonly ReportRow[],
  vouchers: readonly CashFlowVoucher[],
  basis: IndirectBasis,
) {
  const direct = buildCashFlow(rows, vouchers);
  const directOperating = direct.classes.find((total) => total.cashFlowClass === "operating");
  const indirect = buildIndirectCashFlow(
    basis,
    vouchers,
    cashFlowClassOf(basis.rows),
    report.income.month.profit,
    directOperating?.net ?? 0,
  );
  const cashFlow = { ...direct, indirect };
  const checks = [...report.reconciliation.checks, cashFlowCheck(direct)];
  return {
    ...report,
    cashFlow,
    reconciliation: { checks, allPass: checks.every((check) => check.pass) },
  };
}
