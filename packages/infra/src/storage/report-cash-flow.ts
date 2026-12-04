// FAMA-04 (D843): every posted voucher of the month that touches cash, summed per account, for the
// direct-method cash flow. Stage and watermark follow `reportBalances` so the totals tie to its rows.
import type {
  CashFlowLine,
  CashFlowVoucher,
  IndirectBasisStage,
  TrialStage,
} from "@erp/core/domain";
import { amount } from "./report-values.ts";
import type { Connection, Row } from "./types.ts";

// The covering ledger index finds the cash vouchers without touching line rows (D797: 200 vouchers
// with 100,000 cash lines in one month); only their lines are then read and summed per account.
const CASH_ENTRIES_CTE = `WITH cash_entries(entry_id) AS (
    SELECT DISTINCT c.entry_id FROM journal_lines c INDEXED BY journal_lines_ledger_account
    WHERE c.company_id=? AND c.period=? AND c.account_code IN (
      SELECT code FROM accounts WHERE company_id=? AND report_group='cash'))`;
const CASH_FLOW_SQL = `${CASH_ENTRIES_CTE}
  SELECT e.id AS entry_id,e.source_ref,e.accounting_date,l.account_code,
    sum(l.debit_minor) AS debit,sum(l.credit_minor) AS credit
  FROM cash_entries x
  CROSS JOIN journal_entries e ON e.id=x.entry_id
  CROSS JOIN journal_lines l ON l.company_id=e.company_id AND l.entry_id=e.id
  WHERE e.company_id=?`;

export async function cashFlowVouchers(
  db: Connection,
  company: string,
  month: string,
  stage: TrialStage,
  watermark?: number,
): Promise<CashFlowVoucher[]> {
  // Closing journals never touch cash, so post-closing reads the adjusted vouchers.
  const sql = `${CASH_FLOW_SQL} ${stageFilter(stage, watermark)}
    GROUP BY e.sequence,l.account_code ORDER BY e.sequence,l.account_code`;
  const rows = await db.query(sql, [company, month, company, company, ...watermarkArg(watermark)]);
  return groupedVouchers(rows);
}
const stageFilter = (stage: TrialStage, watermark?: number) =>
  `${stage === "unadjusted" ? "AND e.kind<>'adjusting'" : ""}
    ${watermark === undefined ? "" : "AND e.sequence<=?"}`;
const watermarkArg = (watermark?: number) => (watermark === undefined ? [] : [watermark]);

// FAMA-11 (D902): the vouchers without a cash line, closing journals excluded, summed per account in
// one read; the indirect method adds back their non-operating lines. Same indexes as above.
const NON_CASH_LINES_SQL = `${CASH_ENTRIES_CTE}
  SELECT l.account_code,sum(l.debit_minor) AS debit,sum(l.credit_minor) AS credit
  FROM journal_entries e INDEXED BY journal_entries_ledger_date
  CROSS JOIN journal_lines l ON l.company_id=e.company_id AND l.entry_id=e.id
  WHERE e.company_id=? AND e.period=? AND e.id NOT IN (SELECT entry_id FROM cash_entries)
  AND NOT EXISTS(SELECT 1 FROM period_closing_journals c
    WHERE c.company_id=e.company_id AND c.journal_id=e.id)`;

export async function nonCashLines(
  db: Connection,
  company: string,
  month: string,
  stage: IndirectBasisStage,
  watermark?: number,
): Promise<CashFlowLine[]> {
  const sql = `${NON_CASH_LINES_SQL} ${stageFilter(stage, watermark)}
    GROUP BY l.account_code ORDER BY l.account_code`;
  const rows = await db.query(sql, [
    company,
    month,
    company,
    company,
    month,
    ...watermarkArg(watermark),
  ]);
  return rows.map((row) => ({
    account: String(row.account_code),
    debit: amount(row, "debit"),
    credit: amount(row, "credit"),
  }));
}

function groupedVouchers(rows: readonly Row[]): CashFlowVoucher[] {
  const vouchers: (CashFlowVoucher & { lines: CashFlowLine[] })[] = [];
  for (const row of rows) {
    const entryId = String(row.entry_id);
    let voucher = vouchers.at(-1);
    if (voucher?.entryId !== entryId) {
      voucher = {
        entryId,
        sourceRef: String(row.source_ref),
        date: String(row.accounting_date),
        lines: [],
      };
      vouchers.push(voucher);
    }
    voucher.lines.push({
      account: String(row.account_code),
      debit: amount(row, "debit"),
      credit: amount(row, "credit"),
    });
  }
  return vouchers;
}
