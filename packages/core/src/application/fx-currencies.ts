// fx design §4.1, §6.3 (FX-02): the currency register and foreign-currency accounts.
import {
  DomainError,
  MAX_CURRENCY_SCALE,
  checkedPage,
  type Company,
  type Page,
  type PageQuery,
} from "@erp/core/domain";
import type { MasterDataRepository } from "./master-data.ts";
import { FxError, ensure, fxFieldError } from "./fx-errors.ts";

export interface FxCurrency {
  readonly code: string;
  readonly scale: number;
  readonly active: boolean;
  readonly recordedAt: string;
}
export interface AccountCurrency {
  readonly account: string;
  readonly currency: string;
  readonly recordedAt: string;
}
export interface FxCurrencyRepository {
  /** Currencies by code, keyset-paged by code. */
  currencies(company: string, query: PageQuery): Promise<Page<FxCurrency>>;
  currency(company: string, code: string): Promise<FxCurrency | null>;
  insertCurrency(company: string, currency: FxCurrency): Promise<void>;
  deactivateCurrency(company: string, code: string): Promise<void>;
  accountCurrency(company: string, account: string): Promise<AccountCurrency | null>;
  accountHasJournalLines(company: string, account: string): Promise<boolean>;
  insertAccountCurrency(company: string, row: AccountCurrency): Promise<void>;
  /** Registered cash accounts, keyset-paged by account code. */
  accountCurrencies(company: string, query: PageQuery): Promise<Page<AccountCurrency>>;
}

const isAccountCode = (value: unknown) => typeof value === "string" && /^[1-9]\d{3}$/u.test(value);
const MAX_ACCOUNT_PAGE = 100;

export const isCurrencyCode = (value: unknown): value is string =>
  typeof value === "string" && /^[A-Z]{3}$/u.test(value);
const isScale = (value: unknown) =>
  Number.isInteger(value) && Number(value) >= 0 && Number(value) <= MAX_CURRENCY_SCALE;

export async function companyOf(repo: MasterDataRepository, code: string): Promise<Company> {
  const company = await repo.company(code);
  if (!company) throw new DomainError("NOT_FOUND");
  return company;
}

/** One page of the company's currency register; the cursor is the last code returned. */
export function readCurrencies(
  repo: MasterDataRepository,
  company: string,
  query: PageQuery,
): Promise<Page<FxCurrency>> {
  ensure(query.cursor === undefined || isCurrencyCode(query.cursor), "cursor");
  return repo.currencies(company, checkedPage(query));
}

/** One registered currency of this company only, active or not (D777); `NOT_FOUND` otherwise. */
export async function readCurrency(
  repo: MasterDataRepository,
  company: string,
  code: string,
): Promise<FxCurrency> {
  ensure(isCurrencyCode(code), "currency");
  const currency = await repo.currency(company, code);
  if (!currency) throw new DomainError("NOT_FOUND");
  return currency;
}

/** A registered, active foreign currency of the company. */
export async function foreignCurrency(
  repo: MasterDataRepository,
  company: Company,
  code: string,
): Promise<FxCurrency> {
  ensure(isCurrencyCode(code), "currency");
  if (code === company.currency) throw fxFieldError("currency", "accountingCurrency");
  const currency = await repo.currency(company.code, code);
  if (!currency?.active) throw new FxError("FX_CURRENCY_UNKNOWN", { currency: code });
  return currency;
}

/** Registers a currency for this company only; other companies' registers are not consulted (D777). */
export async function registerCurrency(
  repo: MasterDataRepository,
  company: string,
  input: { code: string; scale: number },
  recordedAt: string,
): Promise<FxCurrency> {
  ensure(isCurrencyCode(input.code), "code");
  ensure(isScale(input.scale), "scale");
  if (await repo.currency(company, input.code)) throw new DomainError("CONFLICT");
  const currency = { code: input.code, scale: input.scale, active: true, recordedAt };
  await repo.insertCurrency(company, currency);
  return currency;
}

export async function deactivateCurrency(
  repo: MasterDataRepository,
  owner: Company,
  code: string,
): Promise<FxCurrency> {
  if (code === owner.currency) throw new DomainError("CONFLICT");
  const currency = await foreignCurrency(repo, owner, code);
  await repo.deactivateCurrency(owner.code, code);
  return { ...currency, active: false };
}

/** Only an existing, unused, non-control account may be tied to an active foreign currency. */
export async function registerAccountCurrency(
  repo: MasterDataRepository,
  owner: Company,
  input: { account: string; currency: string },
  recordedAt: string,
): Promise<AccountCurrency> {
  const company = owner.code;
  ensure(isAccountCode(input.account), "account");
  const account = await repo.account(company, input.account);
  if (!account) throw fxFieldError("account", "accountUnknown");
  if (account.purpose === "control") throw fxFieldError("account", "controlAccount");
  await foreignCurrency(repo, owner, input.currency);
  if (await repo.accountCurrency(company, input.account)) throw new DomainError("CONFLICT");
  if (await repo.accountHasJournalLines(company, input.account))
    throw new FxError("FX_ACCOUNT_IN_USE", { account: input.account });
  const row = { account: input.account, currency: input.currency, recordedAt };
  await repo.insertAccountCurrency(company, row);
  return row;
}

/** One page (≤ 100) of the company's cash accounts; the cursor is the last account code returned. */
export function readAccountCurrencies(
  repo: MasterDataRepository,
  company: string,
  query: PageQuery,
): Promise<Page<AccountCurrency>> {
  ensure(query.cursor === undefined || isAccountCode(query.cursor), "cursor");
  ensure(Number.isInteger(query.limit) && query.limit <= MAX_ACCOUNT_PAGE, "limit");
  return repo.accountCurrencies(company, checkedPage(query));
}
