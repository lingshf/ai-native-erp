// FX-02 storage: migration 025 tables; triggers stay the last line of defence.
import type {
  AccountCurrency,
  FxCurrency,
  FxRateFilter,
  FxRateRecord,
  FxRepository,
  FxSettings,
} from "@erp/core/application";
import type { FxRateType } from "@erp/core/domain";
import { page } from "./master-data-rows.ts";
import type { Connection, Row } from "./types.ts";

const currencyRow = (row: Row): FxCurrency => ({
  code: String(row.code),
  scale: Number(row.scale),
  active: Number(row.active) === 1,
  recordedAt: String(row.recorded_at),
});
const rateRow = (row: Row): FxRateRecord => ({
  type: String(row.rate_type) as FxRateType,
  currency: String(row.currency),
  effectiveDate: String(row.valid_from),
  version: Number(row.version),
  rateE8: BigInt(row.rate_e8 as number | bigint),
  factor: BigInt(row.factor as number | bigint),
  note: String(row.note),
  recordedAt: String(row.recorded_at),
});
const settingsRow = (row: Row): FxSettings => ({
  revision: Number(row.revision),
  realizedGain: String(row.realized_gain),
  realizedLoss: String(row.realized_loss),
  unrealizedGain: String(row.unrealized_gain),
  unrealizedLoss: String(row.unrealized_loss),
  effectiveFrom: String(row.effective_from),
  recordedAt: String(row.recorded_at),
});

/** `validFrom.version` keyset; the first page starts before any row. */
function rateCursor(cursor: string | undefined): [string, number] {
  if (!cursor) return ["", 0];
  const [validFrom, version] = cursor.split(".");
  return [validFrom, Number(version)];
}

/** Every version on the latest valid_from <= date, read through the primary key (no scan). */
export const effectiveFxRatesSql = `SELECT * FROM fx_rates
  WHERE company_id=? AND rate_type=? AND currency=? AND valid_from=(
    SELECT valid_from FROM fx_rates WHERE company_id=? AND rate_type=? AND currency=?
      AND valid_from<=? ORDER BY valid_from DESC LIMIT 1)
  ORDER BY version`;
export const effectiveFxRatesParameters = (
  company: string,
  type: FxRateType,
  currency: string,
  date: string,
) => [company, type, currency, company, type, currency, date] as const;

function fxRateRepository(db: Connection) {
  return {
    async fxRates(company: string, filter: FxRateFilter) {
      const [afterDay, afterVersion] = rateCursor(filter.cursor);
      const rows = await db.query(
        `SELECT * FROM fx_rates WHERE company_id=? AND rate_type=? AND currency=?
          AND valid_from>=? AND valid_from<=? AND (valid_from>? OR (valid_from=? AND version>?))
          ORDER BY valid_from,version LIMIT ?`,
        [
          company,
          filter.type,
          filter.currency,
          filter.from ?? "",
          filter.to ?? "9999-12-31",
          afterDay,
          afterDay,
          afterVersion,
          filter.limit + 1,
        ],
      );
      return page(rows, filter, rateRow, (rate) => `${rate.effectiveDate}.${rate.version}`);
    },
    async fxRateCandidates(company: string, type: FxRateType, currency: string, date: string) {
      const parameters = effectiveFxRatesParameters(company, type, currency, date);
      return (await db.query(effectiveFxRatesSql, parameters)).map(rateRow);
    },
    async insertFxRate(company: string, rate: FxRateRecord) {
      await db.query(
        "INSERT INTO fx_rates(company_id,rate_type,currency,valid_from,version,rate_e8,factor,note,recorded_at) VALUES(?,?,?,?,?,?,?,?,?)",
        [
          company,
          rate.type,
          rate.currency,
          rate.effectiveDate,
          rate.version,
          rate.rateE8,
          rate.factor,
          rate.note,
          rate.recordedAt,
        ],
      );
    },
  };
}

function currencyRepository(db: Connection) {
  return {
    async currencies(company: string) {
      const rows = await db.query("SELECT * FROM currencies WHERE company_id=? ORDER BY code", [
        company,
      ]);
      return rows.map(currencyRow);
    },
    async currency(company: string, code: string) {
      const rows = await db.query("SELECT * FROM currencies WHERE company_id=? AND code=?", [
        company,
        code,
      ]);
      return rows[0] ? currencyRow(rows[0]) : null;
    },
    async insertCurrency(company: string, currency: FxCurrency) {
      await db.query(
        "INSERT INTO currencies(company_id,code,scale,active,recorded_at) VALUES(?,?,?,?,?)",
        [company, currency.code, currency.scale, currency.active ? 1 : 0, currency.recordedAt],
      );
    },
    async deactivateCurrency(company: string, code: string) {
      await db.query("UPDATE currencies SET active=0 WHERE company_id=? AND code=?", [
        company,
        code,
      ]);
    },
  };
}

function accountCurrencyRepository(db: Connection) {
  return {
    async accountCurrency(company: string, account: string): Promise<AccountCurrency | null> {
      const rows = await db.query(
        "SELECT * FROM account_currencies WHERE company_id=? AND account=?",
        [company, account],
      );
      if (!rows[0]) return null;
      return {
        account,
        currency: String(rows[0].currency),
        recordedAt: String(rows[0].recorded_at),
      };
    },
    async accountHasJournalLines(company: string, account: string) {
      const rows = await db.query(
        "SELECT 1 FROM journal_lines WHERE company_id=? AND account_code=? LIMIT 1",
        [company, account],
      );
      return rows.length > 0;
    },
    async insertAccountCurrency(company: string, row: AccountCurrency) {
      await db.query(
        "INSERT INTO account_currencies(company_id,account,currency,recorded_at) VALUES(?,?,?,?)",
        [company, row.account, row.currency, row.recordedAt],
      );
    },
  };
}

function fxSettingsRepository(db: Connection) {
  return {
    async fxSettings(company: string) {
      const rows = await db.query(
        "SELECT * FROM fx_settings WHERE company_id=? ORDER BY revision",
        [company],
      );
      return rows.map(settingsRow);
    },
    async insertFxSettings(company: string, settings: FxSettings) {
      await db.query(
        "INSERT INTO fx_settings(company_id,revision,realized_gain,realized_loss,unrealized_gain,unrealized_loss,effective_from,recorded_at) VALUES(?,?,?,?,?,?,?,?)",
        [
          company,
          settings.revision,
          settings.realizedGain,
          settings.realizedLoss,
          settings.unrealizedGain,
          settings.unrealizedLoss,
          settings.effectiveFrom,
          settings.recordedAt,
        ],
      );
    },
    // No foreign-currency posting exists before FX-06/07, so no settings day is in use yet.
    async latestFxSettingsUse(_company: string): Promise<string | null> {
      return null;
    },
  };
}

export function fxRatesRepository(db: Connection): FxRepository {
  return {
    ...currencyRepository(db),
    ...fxRateRepository(db),
    ...accountCurrencyRepository(db),
    ...fxSettingsRepository(db),
  };
}
