import {
  DomainError,
  assertAccountRelationships,
  changedPeriod,
  checkedAccount,
  checkedAccountCode,
  checkedCode,
  checkedCompany,
  checkedExpectedRevision,
  checkedName,
  checkedPage,
  checkedTeachingMonth,
  defaultAccounts,
  type Account,
  type AccountInput,
  type Company,
  type CompanyInput,
  type Page,
  type PageQuery,
  type Period,
} from "@erp/core/domain";
import type { DimensionRepository } from "./dimensions.ts";
import type { JournalRepository } from "./journals.ts";
import type { AiOriginRepository } from "./ai-origins.ts";
import type { BusinessRepository } from "./business-events.ts";
import type { ReportRepository } from "./reports.ts";
import type { ManagementAccountingRepository } from "./management-accounting/actuals.ts";
import type { InsightsRepository } from "./insights.ts";
import type { BudgetRepository } from "./management-accounting/budgets.ts";
import type { SegmentsRepository } from "./management-accounting/segments.ts";
import type { PeriodCloseRepository } from "./period-close.ts";
import type { TradeRepository } from "./trade-master.ts";
import type { TradeDocumentRepository } from "./trade-documents.ts";
import type { TradeQuoteRepository } from "./trade-quotes.ts";
import type { InventoryPageRepository } from "./inventory.ts";
import type { TradeReportingRepository } from "./trade-reporting.ts";
import type { TradeInventoryRepository } from "./trade-inventory-repository.ts";
import type { TaxSettlementRepository } from "./tax-settlement-repository.ts";
import type { FxRepository } from "./fx-rates.ts";
import type { FxTradeAmountsRepository } from "./trade-fx-amounts.ts";
import type { FxSettlementRepository } from "./trade-fx-settlement-repository.ts";
import type { FxRevaluationRepository } from "./fx-revaluation-repository.ts";
import {
  type AccrualControlRepository,
  type AccrualReversalTrigger,
  type OpenedPeriod,
  withAccrualReversals,
} from "./accrual-control.ts";
import { businessError } from "@erp/core/domain";

export interface PeriodChangeCommand {
  readonly company: string;
  readonly month: string;
  readonly revision: number;
  readonly status: Period["status"];
  readonly reason: string;
  readonly confirmed: boolean;
  readonly modules: Period["modules"];
}

export interface MasterDataRepository
  extends DimensionRepository,
    JournalRepository,
    AiOriginRepository,
    BusinessRepository,
    ReportRepository,
    ManagementAccountingRepository,
    InsightsRepository,
    BudgetRepository,
    SegmentsRepository,
    PeriodCloseRepository,
    TradeRepository,
    TradeDocumentRepository,
    TradeQuoteRepository,
    InventoryPageRepository,
    TradeReportingRepository,
    TradeInventoryRepository,
    TaxSettlementRepository,
    FxRepository,
    FxTradeAmountsRepository,
    FxSettlementRepository,
    FxRevaluationRepository,
    AccrualControlRepository {
  company(code: string): Promise<Company | null>;
  companies(query: PageQuery): Promise<Page<Company>>;
  currencyScale(currency: string): Promise<number | null>;
  /** Also registers the accounting currency (FX-02). */
  insertCompany(company: Company, at: string): Promise<void>;
  account(company: string, code: string, at?: string): Promise<Account | null>;
  accounts(company: string, query: PageQuery): Promise<Page<Account>>;
  accountsByCodes(company: string, codes: readonly string[]): Promise<readonly Account[]>;
  contraChildren(company: string, code: string): Promise<readonly Account[]>;
  saveAccount(company: string, account: Account, expected: number): Promise<void>;
  periods(company: string, query: PageQuery): Promise<Page<Period>>;
  period(company: string, month: string): Promise<Period | null>;
  periodChange(
    company: string,
    month: string,
    revision: number,
  ): Promise<{ readonly command: PeriodChangeCommand; readonly result: Period } | null>;
  savePeriod(company: string, period: Period, expected: number): Promise<void>;
  history(
    company: string,
    kind: "company" | "account" | "period",
    key: string,
    revision: number,
    snapshot: Company | Account | Period,
    at: string,
    reason: string,
  ): Promise<void>;
}
export interface MasterDataStore {
  read<T>(work: (repository: MasterDataRepository) => Promise<T>): Promise<T>;
  write<T>(work: (repository: MasterDataRepository) => Promise<T>): Promise<T>;
}
function required<T>(value: T | null): T {
  if (value === null) throw new DomainError("NOT_FOUND");
  return value;
}
function cas(actual: number, expected: number): void {
  if (actual !== checkedExpectedRevision(expected)) throw new DomainError("CONFLICT");
}
export class MasterDataService {
  private readonly store: MasterDataStore;
  private readonly now: () => string;
  private readonly reverseDue: AccrualReversalTrigger | null;
  constructor(
    store: MasterDataStore,
    now = () => new Date().toISOString(),
    reverseDue: AccrualReversalTrigger | null = null,
  ) {
    this.store = store;
    this.now = now;
    this.reverseDue = reverseDue;
  }
  initialize(year: number): Promise<void> {
    return this.store.write(async (repo) => {
      if (!(await repo.company("DEFAULT"))) {
        await this.addCompany(repo, {
          code: "DEFAULT",
          name: "默认公司 / Default company",
          currency: "CNY",
          scale: 2,
          year,
          closeMode: "monthly-teaching",
        });
      }
    });
  }
  private async addCompany(repo: MasterDataRepository, input: CompanyInput): Promise<Company> {
    const company = { ...checkedCompany(input), revision: 1 };
    if (await repo.company(company.code)) throw new DomainError("CONFLICT");
    const scale = await repo.currencyScale(company.currency);
    if (scale !== null && scale !== company.scale) throw new DomainError("CONFLICT");
    const at = this.now();
    await repo.insertCompany(company, at);
    await repo.history(company.code, "company", company.code, 1, company, at, "");
    for (const account of defaultAccounts()) {
      await repo.saveAccount(company.code, account, 0);
      await repo.history(company.code, "account", account.code, 1, account, at, "");
    }
    for (let month = 1; month <= 12; month++) {
      const period: Period = {
        month: `${company.year}-${String(month).padStart(2, "0")}`,
        status: "open",
        revision: 1,
        modules: [],
      };
      await repo.savePeriod(company.code, period, 0);
      await repo.history(company.code, "period", period.month, 1, period, at, "");
    }
    return company;
  }
  createCompany(input: CompanyInput): Promise<Company> {
    return this.store.write((repo) => this.addCompany(repo, input));
  }
  companies(query: PageQuery): Promise<Page<Company>> {
    checkedPage(query);
    if (query.cursor !== undefined) checkedCode(query.cursor);
    return this.store.read((repo) => repo.companies(query));
  }
  accounts(company: string, query: PageQuery): Promise<Page<Account>> {
    checkedCode(company);
    checkedPage(query);
    if (query.cursor !== undefined) checkedAccountCode(query.cursor);
    return this.store.read(async (repo) => {
      required(await repo.company(company));
      return repo.accounts(company, query);
    });
  }
  account(company: string, code: string, at?: string): Promise<Account> {
    checkedCode(company);
    checkedAccountCode(code);
    if (
      at !== undefined &&
      (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/u.test(at) ||
        !Number.isFinite(Date.parse(at)) ||
        new Date(at).toISOString() !== at)
    )
      throw new DomainError("INVALID_INPUT");
    return this.store.read(async (repo) => required(await repo.account(company, code, at)));
  }
  saveAccount(company: string, input: AccountInput, expected: number): Promise<Account> {
    checkedCode(company);
    checkedExpectedRevision(expected);
    const fields = checkedAccount(input);
    return this.store.write(async (repo) => {
      const owner = required(await repo.company(company));
      const old = await repo.account(company, fields.code);
      cas(old?.revision ?? 0, expected);
      if (old?.builtin && owner.closeMode === "monthly-teaching")
        throw new DomainError("INVALID_INPUT", { path: "code", rule: "readOnly" });
      assertAccountRelationships(
        fields,
        fields.contraOf === null ? null : await repo.account(company, fields.contraOf),
        await repo.contraChildren(company, fields.code),
      );
      const account: Account = {
        ...fields,
        builtin: old?.builtin ?? false,
        revision: expected + 1,
      };
      await repo.saveAccount(company, account, expected);
      await repo.history(
        company,
        "account",
        fields.code,
        account.revision,
        account,
        this.now(),
        "",
      );
      return account;
    });
  }
  periods(company: string, query: PageQuery): Promise<Page<Period>> {
    checkedCode(company);
    checkedPage(query);
    if (query.cursor !== undefined) checkedTeachingMonth(query.cursor);
    return this.store.read(async (repo) => {
      required(await repo.company(company));
      return repo.periods(company, query);
    });
  }
  setPeriod(
    company: string,
    month: string,
    expected: number,
    status: Period["status"],
    reason: string,
    confirmed: boolean,
    modules?: Period["modules"],
  ): Promise<OpenedPeriod> {
    checkedCode(company);
    checkedTeachingMonth(month);
    checkedExpectedRevision(expected);
    if (status === "closed") throw new DomainError("INVALID_INPUT");
    const changed = this.store.write(async (repo) => {
      const old = required(await repo.period(company, month));
      if (
        modules !== undefined &&
        (!Array.isArray(modules) ||
          modules.length > 2 ||
          new Set(modules).size !== modules.length ||
          modules.some((module) => module !== "trade" && module !== "tax"))
      )
        throw new DomainError("INVALID_INPUT");
      const command: PeriodChangeCommand | undefined =
        modules !== undefined && confirmed === true
          ? {
              company,
              month,
              revision: expected,
              status,
              reason: checkedName(reason, 160),
              confirmed,
              modules: [...modules],
            }
          : undefined;
      if (command && old.revision !== expected) {
        const accepted = await repo.periodChange(company, month, expected + 1);
        if (accepted && JSON.stringify(accepted.command) === JSON.stringify(command))
          return { period: accepted.result, opened: false };
      }
      cas(old.revision, expected);
      if (
        modules !== undefined &&
        [...modules].sort().join() !== [...old.modules].sort().join() &&
        confirmed !== true
      )
        throw new DomainError("INVALID_INPUT");
      const next = {
        ...changedPeriod(old, status, reason, confirmed),
        modules: modules === undefined ? old.modules : [...modules].sort(),
      };
      if (next.status !== "open" && (await repo.pendingTransfers(company, month)))
        businessError("status", "pending", true);
      await repo.savePeriod(company, next, expected);
      const snapshot = command ? { ...next, command } : next;
      await repo.history(
        company,
        "period",
        month,
        next.revision,
        snapshot,
        this.now(),
        reason.trim(),
      );
      return { period: next, opened: old.status !== "open" && next.status === "open" };
    });
    // FG32-B §4 D1209 ②: a month made open (`frozen → open`) posts the R due in it.
    return changed.then(({ period, opened }) =>
      opened ? withAccrualReversals(this.reverseDue, company, period) : period,
    );
  }
}
