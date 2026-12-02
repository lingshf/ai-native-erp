import type { BudgetAccount, BudgetRepository } from "@erp/core/application";
import type { Connection } from "./types.ts";

// FAMA-08 (D861): budgets per company × month. A save replaces the month's lines and stores the new
// revision in one transaction (the caller holds the write lane and checked the old revision).
const accounts = `SELECT code,name,category,report_group FROM accounts
WHERE company_id=? AND active=1 AND contra_of IS NULL AND category IN ('REVENUE','EXPENSE')
ORDER BY code`;

export function budgetRepository(db: Pick<Connection, "query">): BudgetRepository {
  return {
    async budgetAccounts(company) {
      const rows = await db.query(accounts, [company]);
      return rows.map(
        (row) =>
          ({
            code: String(row.code),
            name: String(row.name),
            category: row.category,
            reportGroup: row.report_group,
          }) as BudgetAccount,
      );
    },
    async budgetMonth(company, month) {
      const [head] = await db.query(
        "SELECT revision FROM ma_budget_months WHERE company_id=? AND month=?",
        [company, month],
      );
      if (!head) return { revision: 0, lines: [] };
      const lines = await db.query(
        "SELECT account_code,amount_minor FROM ma_budget_lines WHERE company_id=? AND month=? ORDER BY account_code",
        [company, month],
      );
      return {
        revision: Number(head.revision),
        lines: lines.map((line) => ({
          account: String(line.account_code),
          amountMinor: Number(line.amount_minor),
        })),
      };
    },
    async replaceBudgetMonth(company, month, revision, lines) {
      await db.query(
        `INSERT INTO ma_budget_months(company_id,month,revision,recorded_at) VALUES(?,?,?,?)
ON CONFLICT(company_id,month) DO UPDATE SET revision=excluded.revision,recorded_at=excluded.recorded_at`,
        [company, month, revision, new Date().toISOString()],
      );
      await db.query("DELETE FROM ma_budget_lines WHERE company_id=? AND month=?", [
        company,
        month,
      ]);
      for (const line of lines)
        await db.query(
          "INSERT INTO ma_budget_lines(company_id,month,account_code,amount_minor) VALUES(?,?,?,?)",
          [company, month, line.account, line.amountMinor],
        );
    },
  };
}
