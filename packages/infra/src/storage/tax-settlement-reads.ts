// TAX-02 (tax design §4 R1–R4, R12, §6, §9): reads of the tax details, events and reconciliation.
import type {
  TaxLegacyDetails,
  TaxReconciliationParts,
  TaxSettlementSettings,
  TaxStoredEvent,
} from "@erp/core/application";
import type { DimensionMap, TaxDetail } from "@erp/core/domain";
import { int, json, optional, str } from "./trade-document-rows.ts";
import type { Connection, Row } from "./types.ts";

type Reader = Pick<Connection, "query">;

/** The source module of an entry is in its receipt (trade-reporting-reconciliation.ts). */
const entryModule = "json_extract(r.result,'$.module')";
const settlementAccounts =
  "SELECT settlement_account FROM tax_settlement_settings WHERE company_id=? UNION SELECT settlement_account FROM tax_position_events WHERE company_id=?";
const unclaimed =
  "NOT EXISTS (SELECT 1 FROM tax_detail_claims c WHERE c.company_id=l.company_id AND c.entry_id=l.entry_id AND c.line_no=l.line_no)";

/**
 * R2: lines of `module` entries on tax control accounts that are no settlement account, with the
 * entries chosen by `tax_date` through journal_entries_tax_date (CROSS JOIN keeps entries outermost).
 * Parameters: company, the two tax-date bounds, module, company, company.
 */
const detailScope = `FROM journal_entries j
  CROSS JOIN receipts r ON r.company_id=j.company_id AND r.idempotency_key=j.receipt_key
  CROSS JOIN journal_lines l ON l.company_id=j.company_id AND l.entry_id=j.id
  CROSS JOIN accounts a ON a.company_id=l.company_id AND a.code=l.account_code
  WHERE j.company_id=? AND j.tax_date>=? AND j.tax_date<=? AND ${entryModule}=?
    AND a.purpose='control' AND a.control_module='TAX' AND a.category IN ('ASSET','LIABILITY')
    AND a.code NOT IN (${settlementAccounts})`;
const monthBounds = (taxPeriod: string) => [`${taxPeriod}-01`, `${taxPeriod}-31`] as const;

export const unsettledDetailsSql = `SELECT l.entry_id,l.line_no,l.account_code,a.category,l.dimensions,
  l.debit_minor-l.credit_minor AS net_minor ${detailScope} AND ${unclaimed} ORDER BY l.entry_id,l.line_no`;

export async function taxUnsettledDetails(
  db: Reader,
  company: string,
  taxPeriod: string,
): Promise<TaxDetail[]> {
  const rows = await db.query(unsettledDetailsSql, [
    company,
    ...monthBounds(taxPeriod),
    "TRADE",
    company,
    company,
  ]);
  return rows.map((row) => ({
    entryId: str(row.entry_id),
    lineNo: int(row.line_no),
    account: str(row.account_code),
    accountType: row.category === "ASSET" ? "ASSET" : "LIABILITY",
    dimensions: json<DimensionMap>(row.dimensions),
    netMinor: int(row.net_minor),
  }));
}

export async function taxLegacyDetails(
  db: Reader,
  company: string,
  taxPeriod: string,
): Promise<TaxLegacyDetails> {
  const [row] = await db.query(
    `SELECT count(*) AS count,coalesce(sum(l.debit_minor-l.credit_minor),0) AS net_minor ${detailScope}`,
    [company, ...monthBounds(taxPeriod), "LEGACY", company, company],
  );
  return { count: int(row.count), netMinor: int(row.net_minor) };
}

export async function taxEarlierUnsettledPeriods(
  db: Reader,
  company: string,
  taxPeriod: string,
): Promise<string[]> {
  // '0' sorts before every date and after the '' of entries without a tax date.
  const rows = await db.query(
    `SELECT DISTINCT substr(j.tax_date,1,7) AS tax_period ${detailScope} AND ${unclaimed} ORDER BY tax_period`,
    [company, "0", `${taxPeriod}-00`, "TRADE", company, company],
  );
  return rows.map((row) => str(row.tax_period));
}

export function storedEvent(row: Row): TaxStoredEvent {
  return {
    sequence: int(row.sequence),
    eventId: str(row.event_id),
    kind: str(row.kind) as TaxStoredEvent["kind"],
    cancels: optional(row.cancels),
    taxPeriod: optional(row.tax_period),
    accountingDate: str(row.accounting_date),
    amountMinor: int(row.amount_minor),
    settlementAccount: str(row.settlement_account),
    journalId: optional(row.journal_id),
    settingsRevision: int(row.settings_revision),
    recordedAt: str(row.recorded_at),
  };
}

export async function taxPositionEvents(db: Reader, company: string): Promise<TaxStoredEvent[]> {
  const rows = await db.query(
    "SELECT * FROM tax_position_events WHERE company_id=? ORDER BY sequence",
    [company],
  );
  return rows.map(storedEvent);
}

export function settingsRow(row: Row): TaxSettlementSettings {
  return {
    revision: int(row.revision),
    boundarySequence: int(row.boundary_sequence),
    settlementAccount: str(row.settlement_account),
    paymentAccount: str(row.payment_account),
    recordedAt: str(row.recorded_at),
  };
}

export async function taxSettlementSettings(
  db: Reader,
  company: string,
): Promise<TaxSettlementSettings | null> {
  const [row] = await db.query(
    "SELECT * FROM tax_settlement_settings WHERE company_id=? ORDER BY revision DESC LIMIT 1",
    [company],
  );
  return row ? settingsRow(row) : null;
}

/** Every posted line of `accounts`, with its entry's module and whether it is claimed (§6). */
const ledgerLines = (accounts: string) => `ledger AS (
  SELECT l.account_code AS account,l.debit_minor-l.credit_minor AS net,
    coalesce(${entryModule},'') AS module,NOT ${unclaimed} AS claimed
  FROM journal_lines l JOIN journal_entries j ON j.company_id=l.company_id AND j.id=l.entry_id
  JOIN receipts r ON r.company_id=j.company_id AND r.idempotency_key=j.receipt_key
  WHERE l.company_id=? AND l.account_code IN (SELECT account FROM ${accounts}))`;
const otherSources = "module NOT IN ('TRADE','TAX')";

/** Tax accounts debit positive: GL, unclaimed TRADE details and lines of other sources. */
const taxAccountsSql = `WITH settlement(account) AS (${settlementAccounts}),
  tax AS (SELECT code AS account FROM accounts WHERE company_id=? AND purpose='control'
    AND control_module='TAX' AND code NOT IN (SELECT account FROM settlement)),
  ${ledgerLines("tax")}
  SELECT t.account,coalesce(sum(g.net),0) AS gl,
    coalesce(sum(CASE WHEN g.module='TRADE' AND NOT g.claimed THEN g.net END),0) AS unclaimed,
    coalesce(sum(CASE WHEN ${otherSources} THEN g.net END),0) AS other
  FROM tax t LEFT JOIN ledger g ON g.account=t.account GROUP BY t.account ORDER BY t.account`;

/** Settlement accounts credit positive, with the effective events fixed to each one. */
const settlementAccountsSql = `WITH settlement(account) AS (${settlementAccounts}),
  ${ledgerLines("settlement")},
  gl AS (SELECT account,sum(-net) AS gl,coalesce(sum(CASE WHEN ${otherSources} THEN -net END),0) AS other
    FROM ledger GROUP BY account),
  events AS (SELECT settlement_account AS account,
      sum(CASE WHEN kind='statement' THEN amount_minor ELSE 0 END) AS statements,
      sum(CASE WHEN kind='payment' THEN amount_minor ELSE 0 END) AS payments
    FROM tax_position_events e WHERE company_id=? AND kind<>'cancel' AND NOT EXISTS (
      SELECT 1 FROM tax_position_events x WHERE x.company_id=e.company_id AND x.cancels=e.event_id)
    GROUP BY settlement_account)
  SELECT s.account,coalesce(g.gl,0) AS gl,coalesce(g.other,0) AS other,
    coalesce(e.statements,0) AS statements,coalesce(e.payments,0) AS payments
  FROM settlement s LEFT JOIN gl g ON g.account=s.account LEFT JOIN events e ON e.account=s.account
  ORDER BY s.account`;

export async function taxReconciliationParts(
  db: Reader,
  company: string,
): Promise<TaxReconciliationParts> {
  const taxRows = await db.query(taxAccountsSql, [company, company, company, company]);
  const settlementRows = await db.query(settlementAccountsSql, [
    company,
    company,
    company,
    company,
  ]);
  return {
    taxAccounts: taxRows.map((row) => ({
      account: str(row.account),
      glMinor: int(row.gl),
      unclaimedMinor: int(row.unclaimed),
      otherMinor: int(row.other),
    })),
    settlementAccounts: settlementRows.map((row) => ({
      account: str(row.account),
      glMinor: int(row.gl),
      otherMinor: int(row.other),
      statementsMinor: int(row.statements),
      paymentsMinor: int(row.payments),
    })),
  };
}
