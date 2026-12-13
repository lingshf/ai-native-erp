import { type Account, type Company, DomainError } from "@erp/core/domain";
import type {
  BankAccount,
  BankAccountOutcome,
  BankAccountRequest,
} from "@erp/core/contracts/bank-statement";
import { bankAccountRequestSchema } from "@erp/core/contracts/bank-statement";
import type { BankStatementContext } from "./bank-statement-import.ts";
import { bankAccountId } from "./bank-statement-keys.ts";
import type { BankAccountRow, BankStatementScope } from "./bank-statement-repository.ts";
import { checkedShape } from "./costing-posting-command.ts";

// FG26-A §2: a bank account names one general ledger cash account. It is never edited or deleted.

const wireAccount = ({ id, accountCode, name, createdAt }: BankAccountRow): BankAccount => ({
  id,
  accountCode,
  name,
  createdAt,
});

export async function bankAccountList(repo: BankStatementScope, company: string) {
  await requiredCompany(repo, company);
  return { items: (await repo.bankAccounts(company)).map(wireAccount) };
}

export async function requiredCompany(repo: BankStatementScope, code: string): Promise<Company> {
  const company = await repo.company(code);
  if (company === null) throw new DomainError("NOT_FOUND");
  return company;
}

/** §2 in order; an unknown account is not a cash account either. */
function ineligible(account: Account | null, company: Company) {
  if (account?.category !== "ASSET" || account.reportGroup !== "cash") return "account_not_cash";
  if (!account.active) return "account_inactive";
  if (account.purpose !== "general") return "account_purpose";
  if (company.scale !== 2) return "currency_scale";
  return null;
}

/** Register once per command key; a retry with the same request answers with the original. */
export async function registerBankAccount(
  ctx: BankStatementContext,
  companyCode: string,
  request: BankAccountRequest,
): Promise<BankAccountOutcome> {
  const { commandKey, accountCode } = checkedShape(bankAccountRequestSchema, request);
  const name = request.name.trim();
  const company = await requiredCompany(ctx.repo, companyCode);
  const id = bankAccountId(ctx.tools.hash, companyCode, commandKey);
  const committed = await ctx.repo.bankAccount(companyCode, id);
  if (committed !== null)
    return committed.accountCode === accountCode && committed.name === name
      ? { status: "replayed", account: wireAccount(committed) }
      : { status: "conflict", reason: "command_reused" };
  const reason = ineligible(await ctx.repo.account(companyCode, accountCode), company);
  if (reason) return { status: "invalid", reason };
  if (await ctx.repo.bankAccountByCode(companyCode, accountCode))
    return { status: "conflict", reason: "account_taken" };
  const row = { id, accountCode, name, commandKey, createdAt: ctx.tools.now() };
  await ctx.repo.insertBankAccount(companyCode, row);
  return { status: "created", account: wireAccount(row) };
}
