// FG32-B AC5d, AC5e and AC8: what must hold on the ledger after every accrual test, whatever it did.
import { expect } from "vitest";
import { withReadonly } from "./trade-ledger.ts";

const queries = {
  /** AC5d: a pending accrual whose R month is closed could never be settled. */
  stranded: `SELECT a.id FROM accruals a
    JOIN periods p ON p.company_id=a.company_id AND p.month=substr(a.reversal_date,1,7)
    LEFT JOIN accrual_settlements s ON s.company_id=a.company_id AND s.accrual_id=a.id
    WHERE s.accrual_id IS NULL AND p.status='closed'`,
  /** AC5e: T + Rsv ≤ MAX after every commit (D1210). */
  overReserved: `SELECT c.company_id FROM ledger_companies c
    WHERE coalesce((SELECT max(turnover_minor) FROM journal_seals s WHERE s.company_id=c.company_id),0)
      + coalesce((SELECT sum(a.amount_minor) FROM accruals a WHERE a.company_id=c.company_id
          AND NOT EXISTS (SELECT 1 FROM accrual_settlements s
            WHERE s.company_id=a.company_id AND s.accrual_id=a.id)),0)
      > 9007199254740991`,
  /** AC8: A and its R or V net to zero on every account. */
  unbalanced: `SELECT a.id, l.account_code FROM accruals a
    JOIN accrual_settlements s ON s.company_id=a.company_id AND s.accrual_id=a.id
    JOIN journal_lines l ON l.company_id=a.company_id AND l.entry_id IN (a.accrual_entry_id, s.entry_id)
    GROUP BY a.id, l.account_code HAVING sum(l.debit_minor) <> sum(l.credit_minor)`,
  /** AC8: R is dated on the reversal date, V on the accrual date. */
  misdated: `SELECT a.id FROM accruals a
    JOIN accrual_settlements s ON s.company_id=a.company_id AND s.accrual_id=a.id
    JOIN journal_entries e ON e.company_id=a.company_id AND e.id=s.entry_id
    WHERE e.accounting_date <> CASE s.outcome WHEN 'reversed' THEN a.reversal_date ELSE a.accrual_date END`,
  /** AC8: A moves the P&L account by the amount, on the side the kind says, in month M. */
  misposted: `SELECT a.id FROM accruals a
    JOIN journal_entries e ON e.company_id=a.company_id AND e.id=a.accrual_entry_id
    JOIN journal_lines l ON l.company_id=a.company_id AND l.entry_id=a.accrual_entry_id
      AND l.account_code=a.pl_account
    WHERE e.period <> a.period OR l.debit_minor - l.credit_minor <>
      CASE a.kind WHEN 'expense' THEN a.amount_minor ELSE -a.amount_minor END`,
  /**
   * AC8 the other way: every ACCRUE journal is some accrual's A, or its R or V, in the same
   * company and under the role its source says — no ACCRUE journal is left without its accrual.
   */
  orphaned: `SELECT e.company_id, e.id, e.source_ref FROM journal_entries e
    WHERE e.source_ref LIKE 'ACCRUE:%'
      AND NOT EXISTS (SELECT 1 FROM accruals a
        WHERE a.company_id=e.company_id AND a.accrual_entry_id=e.id
          AND e.source_ref='ACCRUE:'||a.id||':post')
      AND NOT EXISTS (SELECT 1 FROM accrual_settlements s
        WHERE s.company_id=e.company_id AND s.entry_id=e.id
          AND e.source_ref='ACCRUE:'||s.accrual_id||
            CASE s.outcome WHEN 'reversed' THEN ':rev' ELSE ':void' END)`,
} as const;

/** Asserts every invariant holds on `filename`; each query lists the rows that break it. */
export async function expectAccrualInvariants(filename: string) {
  const broken = await withReadonly(filename, (raw) =>
    Object.fromEntries(
      Object.entries(queries).map(([name, sql]) => [name, raw.prepare(sql).all()]),
    ),
  );
  expect(broken).toEqual(Object.fromEntries(Object.keys(queries).map((name) => [name, []])));
}
