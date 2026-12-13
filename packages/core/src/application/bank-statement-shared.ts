import { DomainError } from "@erp/core/domain";
import { minorText } from "./bank-statement-csv.ts";
import type { BankStatementScope } from "./bank-statement-repository.ts";

// FG26: the helpers statement reads and matching share.

export const money = (minor: number | bigint) => minorText(BigInt(minor));

export async function requiredStatement(repo: BankStatementScope, company: string, id: string) {
  const statement = await repo.bankStatement(company, id);
  if (statement === null) throw new DomainError("NOT_FOUND");
  return statement;
}
