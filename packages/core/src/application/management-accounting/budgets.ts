// FAMA-08 (D846, D861): the month's budget per account. GET reads it with the accounts that can
// carry one; PUT replaces the whole month under an optimistic revision. Budgets are not books, so
// the month need not be open.
import {
  DomainError,
  budgetError,
  checkBudgetRows,
  checkedCode,
  checkedTeachingMonth,
  type ReportGroup,
} from "@erp/core/domain";
import type { MasterDataRepository, MasterDataStore } from "../master-data.ts";
import { readBudgetActual, type BudgetActual } from "./budget-actual.ts";
import { decimalRatio } from "./cvp.ts";

/** An active, non-contra revenue or expense account (D861). */
export interface BudgetAccount {
  readonly code: string;
  readonly name: string;
  readonly category: "REVENUE" | "EXPENSE";
  readonly reportGroup: ReportGroup;
}
export interface BudgetMonth {
  /** 0 when the month has no budget. */
  readonly revision: number;
  readonly lines: readonly { readonly account: string; readonly amountMinor: number }[];
}
export interface BudgetRepository {
  /** The company's budgetable accounts in code order. */
  budgetAccounts(company: string): Promise<BudgetAccount[]>;
  budgetMonth(company: string, month: string): Promise<BudgetMonth>;
  /** Replaces every line of the month and stores `revision`; the caller checked the old one. */
  replaceBudgetMonth(
    company: string,
    month: string,
    revision: number,
    lines: readonly { readonly account: string; readonly amountMinor: bigint }[],
  ): Promise<void>;
}
export interface BudgetRequest {
  readonly company: string;
  readonly month: string;
}
export interface BudgetSaveRequest extends BudgetRequest {
  readonly revision: number;
  readonly rows: readonly { readonly account: string; readonly amount: string }[];
}
export interface BudgetView extends BudgetRequest {
  readonly revision: number;
  readonly currency: string;
  readonly scale: number;
  readonly accounts: readonly BudgetAccount[];
  readonly rows: readonly { readonly account: string; readonly amount: string }[];
}
type BudgetReads = Pick<MasterDataRepository, "company" | "budgetAccounts" | "budgetMonth">;

export const budgetAmount = (minor: bigint | number, scale: number) =>
  decimalRatio(BigInt(minor), 10n ** BigInt(scale), scale);

function checkedRequest(request: BudgetRequest) {
  checkedCode(request.company);
  checkedTeachingMonth(request.month);
}

async function readBudget(repo: BudgetReads, { company, month }: BudgetRequest) {
  const owner = await repo.company(company);
  if (!owner) throw new DomainError("NOT_FOUND");
  const saved = await repo.budgetMonth(company, month);
  return {
    company,
    month,
    revision: saved.revision,
    currency: owner.currency,
    scale: owner.scale,
    accounts: await repo.budgetAccounts(company),
    rows: saved.lines.map((line) => ({
      account: line.account,
      amount: budgetAmount(line.amountMinor, owner.scale),
    })),
  } satisfies BudgetView;
}

export class BudgetService {
  private readonly store: MasterDataStore;
  constructor(store: MasterDataStore) {
    this.store = store;
  }
  budget(request: BudgetRequest): Promise<BudgetView> {
    checkedRequest(request);
    return this.store.read((repo) => readBudget(repo, request));
  }
  /** A stale revision is 409 `revision`/`stale`; the first invalid row is 400 (D861). */
  saveBudget(request: BudgetSaveRequest): Promise<BudgetView> {
    checkedRequest(request);
    const { company, month, revision, rows } = request;
    if (!Number.isSafeInteger(revision) || revision < 0 || !Array.isArray(rows))
      throw new DomainError("INVALID_INPUT");
    return this.store.write(async (repo) => {
      const before = await readBudget(repo, request);
      if (before.revision !== revision) budgetError("revision", "stale");
      const eligible = new Set(before.accounts.map((account) => account.code));
      const checked = checkBudgetRows(rows, eligible, before.scale);
      const [issue] = checked.issues;
      if (issue) budgetError(issue.path.join("."), issue.rule);
      await repo.replaceBudgetMonth(company, month, revision + 1, checked.lines);
      return readBudget(repo, request);
    });
  }
  budgetActual(request: BudgetRequest): Promise<BudgetActual> {
    checkedRequest(request);
    return this.store.read((repo) => readBudgetActual(repo, request.company, request.month));
  }
}
