// FX-02 storage: migration 025 tables; triggers stay the last line of defence.
import type {
  AccountCurrency,
  FxCurrency,
  FxRateFilter,
  FxRateRecord,
  FxRepository,
  FxSettings,
} from "@erp/core/application";
import type { FxRateType, PageQuery } from "@erp/core/domain";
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

/** The highest version on the latest valid_from <= date: one row, read backwards along the primary key. */
export const effectiveFxRateSql = `SELECT * FROM fx_rates
  WHERE company_id=? AND rate_type=? AND currency=? AND valid_from<=?
  ORDER BY valid_from DESC, version DESC LIMIT 1`;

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
    async effectiveFxRate(company: string, type: FxRateType, currency: string, date: string) {
      const rows = await db.query(effectiveFxRateSql, [company, type, currency, date]);
      return rows[0] ? rateRow(rows[0]) : null;
    },
    async latestFxRateVersion(
      company: string,
      type: FxRateType,
      currency: string,
      validFrom: string,
    ) {
      const rows = await db.query(
        "SELECT MAX(version) AS version FROM fx_rates WHERE company_id=? AND rate_type=? AND currency=? AND valid_from=?",
        [company, type, currency, validFrom],
      );
      return Number(rows[0]?.version ?? 0);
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
    async currencies(company: string, query: PageQuery) {
      const rows = await db.query(
        "SELECT * FROM currencies WHERE company_id=? AND code>? ORDER BY code LIMIT ?",
        [company, query.cursor ?? "", query.limit + 1],
      );
      return page(rows, query, currencyRow, (currency) => currency.code);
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
  const accountRow = (row: Row): AccountCurrency => ({
    account: String(row.account),
    currency: String(row.currency),
    recordedAt: String(row.recorded_at),
  });
  return {
    async accountCurrency(company: string, account: string): Promise<AccountCurrency | null> {
      const rows = await db.query(
        "SELECT * FROM account_currencies WHERE company_id=? AND account=?",
        [company, account],
      );
      return rows[0] ? accountRow(rows[0]) : null;
    },
    /** Primary-key order (company_id, account): one keyset range read. */
    async accountCurrencies(company: string, query: PageQuery) {
      const rows = await db.query(
        "SELECT * FROM account_currencies WHERE company_id=? AND account>? ORDER BY account LIMIT ?",
        [company, query.cursor ?? "", query.limit + 1],
      );
      return page(rows, query, accountRow, (row) => row.account);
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
    async fxSettingsPage(company: string, query: PageQuery) {
      const rows = await db.query(
        "SELECT * FROM fx_settings WHERE company_id=? AND revision>? ORDER BY revision LIMIT ?",
        [company, Number(query.cursor ?? 0), query.limit + 1],
      );
      return page(rows, query, settingsRow, (settings) => String(settings.revision));
    },
    async effectiveFxSettings(company: string, date: string) {
      const rows = await db.query(
        "SELECT * FROM fx_settings WHERE company_id=? AND effective_from<=? ORDER BY effective_from DESC, revision DESC LIMIT 1",
        [company, date],
      );
      return rows[0] ? settingsRow(rows[0]) : null;
    },
    async latestFxSettings(company: string) {
      const rows = await db.query(
        "SELECT * FROM fx_settings WHERE company_id=? ORDER BY revision DESC LIMIT 1",
        [company],
      );
      return rows[0] ? settingsRow(rows[0]) : null;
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
    // D771: foreign settlements and applies pick their realized accounts by the settings in force.
    async latestFxSettingsUse(company: string): Promise<string | null> {
      const [row] = await db.query(
        `SELECT max(day) day FROM (
          SELECT p.accounting_date day FROM fx_settlement_amounts x JOIN settlements p
            ON p.company_id=x.company_id AND p.settlement_id=x.settlement_id AND p.item_id=x.item_id
          WHERE x.company_id=?
          UNION ALL
          SELECT a.accounting_date FROM trade_actions a
          WHERE a.company_id=? AND a.kind='apply' AND EXISTS (SELECT 1 FROM fx_action_item_amounts x
            WHERE x.company_id=a.company_id AND x.action_id=a.action_id)
          UNION ALL -- FX-07: original runs, cancelled or not; cancel runs read no settings.
          SELECT revaluation_date FROM fx_revaluation_runs WHERE company_id=? AND cancels IS NULL)`,
        [company, company, company],
      );
      return row?.day === null || row?.day === undefined ? null : String(row.day);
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
