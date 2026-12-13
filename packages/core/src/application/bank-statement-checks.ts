import { addTradeDays } from "@erp/core/domain";
import type { BankStatementIssue } from "@erp/core/contracts/bank-statement";
import type { CheckedStatementForm } from "./bank-statement-form.ts";
import type { ContinuityBasis } from "./bank-statement-keys.ts";
import type { BankAccountRow, BankStatementScope } from "./bank-statement-repository.ts";

// FG26-A §4 steps 3 and 4: continuity against the previous statement or the ledger, then
// duplicates. Each check runs only when the fields it reads are valid.

export interface StatementChecks {
  readonly issues: readonly BankStatementIssue[];
  /** Null when the start date is invalid, so continuity could not be judged. */
  readonly basis: ContinuityBasis | null;
}

/** Steps 3 and 4 for one checked form of `account`; `fileSha256` names its canonical text. */
export async function checkStatementHistory(
  repo: BankStatementScope,
  company: string,
  account: BankAccountRow,
  form: CheckedStatementForm,
  fileSha256: string,
): Promise<StatementChecks> {
  const continuity = await checkContinuity(repo, company, account, form);
  const duplicates = await checkDuplicates(repo, company, account.id, form, fileSha256);
  return { issues: [...continuity.issues, ...duplicates], basis: continuity.basis };
}

async function checkContinuity(
  repo: BankStatementScope,
  company: string,
  account: BankAccountRow,
  form: CheckedStatementForm,
): Promise<StatementChecks> {
  const { startDate, openingMinor } = form;
  if (startDate === null) return { issues: [], basis: null };
  const previous = await repo.latestBankStatement(company, account.id);
  const issues: BankStatementIssue[] = [];
  if (previous === null) {
    const ledgerMinor = await repo.ledgerBalanceBefore(company, account.accountCode, startDate);
    if (openingMinor !== null && openingMinor !== ledgerMinor)
      issues.push({ code: "opening_mismatch", field: "opening" });
    return { issues, basis: { ledgerMinor } };
  }
  const closingMinor = BigInt(previous.closingMinor);
  if (openingMinor !== null && openingMinor !== closingMinor)
    issues.push({ code: "opening_mismatch", field: "opening" });
  if (startDate <= previous.endDate) issues.push({ code: "statement_overlap", field: "startDate" });
  else if (startDate !== addTradeDays(previous.endDate, 1))
    issues.push({ code: "statement_gap", field: "startDate" });
  return { issues, basis: { previous: { id: previous.id, closingMinor } } };
}

async function checkDuplicates(
  repo: BankStatementScope,
  company: string,
  bankAccount: string,
  form: CheckedStatementForm,
  fileSha256: string,
): Promise<BankStatementIssue[]> {
  const issues: BankStatementIssue[] = [];
  const { lines } = form.csv;
  if (lines.length && (await repo.bankStatementFileTaken(company, bankAccount, fileSha256)))
    issues.push({ code: "duplicate_file", field: "csv" });
  const taken = new Set(
    lines.length
      ? await repo.bankRefsTaken(
          company,
          bankAccount,
          lines.map((l) => l.bankRef),
        )
      : [],
  );
  for (const line of lines)
    if (taken.has(line.bankRef)) issues.push({ code: "duplicate_bank_ref", line: line.lineNo });
  const { number } = form;
  if (number !== null && (await repo.bankStatementNumberTaken(company, bankAccount, number)))
    issues.push({ code: "duplicate_number", field: "number" });
  return issues;
}
