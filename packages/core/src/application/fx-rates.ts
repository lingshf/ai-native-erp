// fx design §4 (FX-02): versioned rates; the FX master-data service over currencies and settings.
import {
  QUOTATION_FACTORS,
  RATE_SCALE,
  checkedPage,
  parseRate,
  selectRate,
  type FxRateType,
  type FxRateVersion,
  type Page,
  type PageQuery,
} from "@erp/core/domain";
import type { MasterDataStore } from "./master-data.ts";
import { FxError, ensure, fxFieldError, isDay } from "./fx-errors.ts";
import {
  companyOf,
  deactivateCurrency,
  foreignCurrency,
  isCurrencyCode,
  readAccountCurrencies,
  readCurrencies,
  readCurrency,
  registerAccountCurrency,
  registerCurrency,
  type AccountCurrency,
  type FxCurrency,
  type FxCurrencyRepository,
} from "./fx-currencies.ts";
import {
  readEffectiveFxSettings,
  readFxSettings,
  saveFxSettings,
  type FxSettings,
  type FxSettingsInput,
  type FxSettingsRepository,
} from "./fx-settings.ts";

export interface FxRateRecord extends FxRateVersion {
  readonly note: string;
  readonly recordedAt: string;
}
export interface FxRateFilter {
  readonly type: FxRateType;
  readonly currency: string;
  readonly from?: string;
  readonly to?: string;
  readonly limit: number;
  /** `validFrom.version` of the last row already returned. */
  readonly cursor?: string;
}
export interface FxRateInput {
  readonly type: FxRateType;
  readonly currency: string;
  readonly validFrom: string;
  /** Decimal text, at most 8 decimals; see FX-01 `parseRate`. */
  readonly rate: string;
  readonly factor: number;
  readonly note?: string;
}
/** API shape of a rate version: the rate as exact 8-decimal text. */
export interface FxRateView {
  readonly type: FxRateType;
  readonly currency: string;
  readonly validFrom: string;
  readonly version: number;
  readonly rate: string;
  readonly factor: number;
  readonly note: string;
  readonly recordedAt: string;
}

export interface FxRepository extends FxCurrencyRepository, FxSettingsRepository {
  fxRates(company: string, filter: FxRateFilter): Promise<Page<FxRateRecord>>;
  /** The highest version on the latest valid_from on or before `date`; one primary-key row. */
  effectiveFxRate(
    company: string,
    type: FxRateType,
    currency: string,
    date: string,
  ): Promise<FxRateRecord | null>;
  /** The highest version already on `validFrom`, 0 when none. */
  latestFxRateVersion(
    company: string,
    type: FxRateType,
    currency: string,
    validFrom: string,
  ): Promise<number>;
  insertFxRate(company: string, rate: FxRateRecord): Promise<void>;
}

const RATE_TYPES: readonly string[] = ["spot", "closing"] satisfies FxRateType[];
const MAX_NOTE = 200;
const RATE_CURSOR = /^\d{4}-\d{2}-\d{2}\.[1-9]\d{0,8}$/u;

export function formatRate(rateE8: bigint): string {
  const fraction = String(rateE8 % RATE_SCALE).padStart(String(RATE_SCALE).length - 1, "0");
  return `${rateE8 / RATE_SCALE}.${fraction}`;
}
export function fxRateView(rate: FxRateRecord): FxRateView {
  return {
    type: rate.type,
    currency: rate.currency,
    validFrom: rate.effectiveDate,
    version: rate.version,
    rate: formatRate(rate.rateE8),
    factor: Number(rate.factor),
    note: rate.note,
    recordedAt: rate.recordedAt,
  };
}

const isFactor = (value: unknown) =>
  Number.isInteger(value) && QUOTATION_FACTORS.includes(BigInt(Number(value)));

function checkedRateInput(input: FxRateInput): Pick<FxRateRecord, "rateE8" | "factor" | "note"> {
  ensure(RATE_TYPES.includes(input.type), "type");
  ensure(isDay(input.validFrom), "validFrom");
  ensure(isFactor(input.factor), "factor");
  const note = input.note ?? "";
  ensure(typeof note === "string" && note.length <= MAX_NOTE, "note");
  const parsed = parseRate(typeof input.rate === "string" ? input.rate : "");
  if (!parsed.ok) throw fxFieldError("rate");
  return { rateE8: parsed.rateE8, factor: BigInt(input.factor), note };
}

function checkedRateFilter(filter: FxRateFilter): FxRateFilter {
  ensure(RATE_TYPES.includes(filter.type), "type");
  ensure(filter.from === undefined || isDay(filter.from), "from");
  ensure(filter.to === undefined || isDay(filter.to), "to");
  ensure(filter.cursor === undefined || RATE_CURSOR.test(filter.cursor), "cursor");
  checkedPage(filter);
  return filter;
}

export class FxService {
  private readonly store: MasterDataStore;
  private readonly now: () => string;
  constructor(store: MasterDataStore, now = () => new Date().toISOString()) {
    this.store = store;
    this.now = now;
  }
  currencies(company: string, query: PageQuery): Promise<Page<FxCurrency>> {
    return this.store.read(async (repo) => {
      await companyOf(repo, company);
      return readCurrencies(repo, company, query);
    });
  }
  currency(company: string, code: string): Promise<FxCurrency> {
    return this.store.read(async (repo) => {
      await companyOf(repo, company);
      return readCurrency(repo, company, code);
    });
  }
  registerCurrency(company: string, input: { code: string; scale: number }): Promise<FxCurrency> {
    return this.store.write(async (repo) => {
      await companyOf(repo, company);
      return registerCurrency(repo, company, input, this.now());
    });
  }
  deactivateCurrency(company: string, code: string): Promise<FxCurrency> {
    return this.store.write(async (repo) => {
      return deactivateCurrency(repo, await companyOf(repo, company), code);
    });
  }
  rates(company: string, filter: FxRateFilter): Promise<Page<FxRateView>> {
    return this.store.read(async (repo) => {
      const owner = await companyOf(repo, company);
      ensure(isCurrencyCode(filter.currency), "currency");
      if (!(await repo.currency(owner.code, filter.currency)))
        throw new FxError("FX_CURRENCY_UNKNOWN", { currency: filter.currency });
      const page = await repo.fxRates(company, checkedRateFilter(filter));
      return { items: page.items.map(fxRateView), nextCursor: page.nextCursor };
    });
  }
  addRate(company: string, input: FxRateInput): Promise<FxRateView> {
    return this.store.write(async (repo) => {
      const owner = await companyOf(repo, company);
      const checked = checkedRateInput(input);
      await foreignCurrency(repo, owner, input.currency);
      const { type, currency, validFrom } = input;
      const latest = await repo.latestFxRateVersion(company, type, currency, validFrom);
      const rate: FxRateRecord = {
        ...checked,
        type: input.type,
        currency: input.currency,
        effectiveDate: input.validFrom,
        version: latest + 1,
        recordedAt: this.now(),
      };
      await repo.insertFxRate(company, rate);
      return fxRateView(rate);
    });
  }
  effectiveRate(
    company: string,
    query: { type: FxRateType; currency: string; date: string },
  ): Promise<FxRateView> {
    return this.store.read(async (repo) => {
      await companyOf(repo, company);
      ensure(RATE_TYPES.includes(query.type), "type");
      ensure(isCurrencyCode(query.currency), "currency");
      ensure(isDay(query.date), "date");
      const { type, currency, date } = query;
      const found = await repo.effectiveFxRate(company, type, currency, date);
      const selected = selectRate(found ? [found] : [], { type, currency, businessDate: date });
      if (!selected.ok) throw new FxError("FX_RATE_MISSING", { currency, date });
      return fxRateView(selected.rate);
    });
  }
  registerAccountCurrency(
    company: string,
    input: { account: string; currency: string },
  ): Promise<AccountCurrency> {
    return this.store.write(async (repo) => {
      const owner = await companyOf(repo, company);
      return registerAccountCurrency(repo, owner, input, this.now());
    });
  }
  accountCurrencies(company: string, query: PageQuery): Promise<Page<AccountCurrency>> {
    return this.store.read(async (repo) => {
      await companyOf(repo, company);
      return readAccountCurrencies(repo, company, query);
    });
  }
  settings(company: string, query: PageQuery): Promise<Page<FxSettings>> {
    return this.store.read(async (repo) => {
      await companyOf(repo, company);
      return readFxSettings(repo, company, query);
    });
  }
  effectiveSettings(company: string, date: string): Promise<FxSettings> {
    return this.store.read(async (repo) => {
      await companyOf(repo, company);
      return readEffectiveFxSettings(repo, company, date);
    });
  }
  saveSettings(company: string, input: FxSettingsInput): Promise<FxSettings> {
    return this.store.write(async (repo) => {
      await companyOf(repo, company);
      return saveFxSettings(repo, company, input, this.now());
    });
  }
}
