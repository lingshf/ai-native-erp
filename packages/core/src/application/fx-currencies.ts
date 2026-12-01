// fx design §4.1, §6.3 (FX-02): the currency register and foreign-currency accounts.
import { DomainError, MAX_CURRENCY_SCALE, type Company } from "@erp/core/domain";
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
  currencies(company: string): Promise<readonly FxCurrency[]>;
  currency(company: string, code: string): Promise<FxCurrency | null>;
  insertCurrency(company: string, currency: FxCurrency): Promise<void>;
  deactivateCurrency(company: string, code: string): Promise<void>;
  accountCurrency(company: string, account: string): Promise<AccountCurrency | null>;
  accountHasJournalLines(company: string, account: string): Promise<boolean>;
  insertAccountCurrency(company: string, row: AccountCurrency): Promise<void>;
}

export const isCurrencyCode = (value: unknown): value is string =>
  typeof value === "string" && /^[A-Z]{3}$/u.test(value);
const isScale = (value: unknown) =>
  Number.isInteger(value) && Number(value) >= 0 && Number(value) <= MAX_CURRENCY_SCALE;

export async function companyOf(repo: MasterDataRepository, code: string): Promise<Company> {
  const company = await repo.company(code);
  if (!company) throw new DomainError("NOT_FOUND");
  return company;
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

/** A new currency must keep the scale every other company already uses for the same code. */
export async function registerCurrency(
  repo: MasterDataRepository,
  company: string,
  input: { code: string; scale: number },
  recordedAt: string,
): Promise<FxCurrency> {
  ensure(isCurrencyCode(input.code), "code");
  ensure(isScale(input.scale), "scale");
  if (await repo.currency(company, input.code)) throw new DomainError("CONFLICT");
  const scale = await repo.currencyScale(input.code);
  if (scale !== null && scale !== input.scale) throw new DomainError("CONFLICT");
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
  ensure(typeof input.account === "string" && /^[1-9]\d{3}$/u.test(input.account), "account");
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
