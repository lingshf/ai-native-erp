// TAX-02 (tax design §3, §9): writes of settings and position events. Each runs inside the caller's
// write transaction; the database constraints and triggers of migration 024 guard the shapes.
import type {
  TaxCancelInsert,
  TaxPaymentInsert,
  TaxSettingsInsert,
  TaxSettlementRepository,
  TaxSettlementSettings,
  TaxStatementInsert,
} from "@erp/core/application";
import type { TaxSettlementGroup } from "@erp/core/domain";
import {
  settingsRow,
  taxEarlierUnsettledPeriods,
  taxLegacyDetails,
  taxPositionEvents,
  taxReconciliationParts,
  taxSettlementSettings,
  taxUnsettledDetails,
} from "./tax-settlement-reads.ts";
import { taxCodeAccountUsed, taxEvent, taxEventsPage } from "./tax-settlement-history.ts";
import { int } from "./trade-document-rows.ts";
import type { Connection } from "./types.ts";

type Writer = Pick<Connection, "query">;

const lastSequence =
  "(SELECT coalesce(max(sequence),0) FROM tax_position_events WHERE company_id=?)";

/** R5: the new revision records the last event sequence as its boundary. */
export async function insertTaxSettings(
  db: Writer,
  input: TaxSettingsInsert,
): Promise<TaxSettlementSettings> {
  const { company, settlementAccount, paymentAccount, recordedAt } = input;
  const [row] = await db.query(
    `INSERT INTO tax_settlement_settings(company_id,revision,boundary_sequence,settlement_account,payment_account,recorded_at)
      VALUES(?,(SELECT coalesce(max(revision),0)+1 FROM tax_settlement_settings WHERE company_id=?),${lastSequence},?,?,?)
      RETURNING *`,
    [company, company, company, settlementAccount, paymentAccount, recordedAt],
  );
  return settingsRow(row);
}

interface EventRow {
  readonly company: string;
  readonly eventId: string;
  readonly kind: "statement" | "payment";
  readonly taxPeriod: string | null;
  readonly accountingDate: string;
  readonly amountMinor: number;
  readonly settlementAccount: string;
  readonly journalId: string | null;
  readonly settingsRevision: number;
  readonly recordedAt: string;
}

async function insertEvent(db: Writer, event: EventRow): Promise<number> {
  const [row] = await db.query(
    `INSERT INTO tax_position_events(company_id,sequence,event_id,kind,tax_period,accounting_date,amount_minor,settlement_account,journal_id,settings_revision,recorded_at)
      VALUES(?,${lastSequence}+1,?,?,?,?,?,?,?,?,?) RETURNING sequence`,
    [
      event.company,
      event.company,
      event.eventId,
      event.kind,
      event.taxPeriod,
      event.accountingDate,
      event.amountMinor,
      event.settlementAccount,
      event.journalId,
      event.settingsRevision,
      event.recordedAt,
    ],
  );
  return int(row.sequence);
}

/** One group and its details; the details go in as one JSON array rather than row by row. */
async function insertGroup(
  db: Writer,
  company: string,
  eventId: string,
  group: TaxSettlementGroup,
) {
  await db.query(
    "INSERT INTO tax_statement_lines(company_id,event_id,group_no,account,dimensions,net_minor,journal_line_no,detail_count) VALUES(?,?,?,?,?,?,?,?)",
    [
      company,
      eventId,
      group.groupNo,
      group.account,
      JSON.stringify(group.dimensions),
      group.netMinor,
      group.journalLineNo,
      group.details.length,
    ],
  );
  await db.query(
    `INSERT INTO tax_statement_details(company_id,event_id,entry_id,line_no,group_no,net_minor)
      SELECT ?,?,json_extract(value,'$.entryId'),json_extract(value,'$.lineNo'),?,json_extract(value,'$.netMinor')
      FROM json_each(?)`,
    [company, eventId, group.groupNo, JSON.stringify(group.details)],
  );
}

/** R3, R6: the event, every group (zero groups too), their details and the claims. */
export async function insertTaxStatement(db: Writer, input: TaxStatementInsert): Promise<number> {
  const { groups, ...event } = input;
  const sequence = await insertEvent(db, { ...event, kind: "statement" });
  for (const group of groups) await insertGroup(db, input.company, input.eventId, group);
  await db.query(
    "INSERT INTO tax_detail_claims(company_id,entry_id,line_no,event_id) SELECT company_id,entry_id,line_no,event_id FROM tax_statement_details WHERE company_id=? AND event_id=?",
    [input.company, input.eventId],
  );
  return sequence;
}

export function insertTaxPayment(db: Writer, input: TaxPaymentInsert): Promise<number> {
  return insertEvent(db, { ...input, kind: "payment", taxPeriod: null });
}

/** The cancelled event's column, so a cancel copies its amount and settlement account (R13). */
const cancelledColumn = (column: string) =>
  `(SELECT ${column} FROM tax_position_events WHERE company_id=? AND event_id=?)`;

/** R13: the cancel event, then the release of the cancelled statement's claims. */
export async function insertTaxCancel(db: Writer, input: TaxCancelInsert): Promise<number> {
  const { company, eventId, cancels, accountingDate, journalId, settingsRevision, recordedAt } =
    input;
  const [row] = await db.query(
    `INSERT INTO tax_position_events(company_id,sequence,event_id,kind,cancels,accounting_date,amount_minor,settlement_account,journal_id,settings_revision,recorded_at)
      VALUES(?,${lastSequence}+1,?,'cancel',?,?,${cancelledColumn("amount_minor")},${cancelledColumn("settlement_account")},?,?,?)
      RETURNING sequence`,
    [
      company,
      company,
      eventId,
      cancels,
      accountingDate,
      company,
      cancels,
      company,
      cancels,
      journalId,
      settingsRevision,
      recordedAt,
    ],
  );
  await db.query("DELETE FROM tax_detail_claims WHERE company_id=? AND event_id=?", [
    company,
    cancels,
  ]);
  return int(row.sequence);
}

export function taxSettlementRepository(db: Connection): TaxSettlementRepository {
  return {
    taxUnsettledDetails: (company, taxPeriod) => taxUnsettledDetails(db, company, taxPeriod),
    taxLegacyDetails: (company, taxPeriod) => taxLegacyDetails(db, company, taxPeriod),
    taxEarlierUnsettledPeriods: (company, taxPeriod) =>
      taxEarlierUnsettledPeriods(db, company, taxPeriod),
    taxPositionEvents: (company) => taxPositionEvents(db, company),
    taxEventsPage: (company, beforeSequence, limit) =>
      taxEventsPage(db, company, beforeSequence, limit),
    taxEvent: (company, eventId) => taxEvent(db, company, eventId),
    taxCodeAccountUsed: (company, account) => taxCodeAccountUsed(db, company, account),
    taxSettlementSettings: (company) => taxSettlementSettings(db, company),
    taxReconciliationParts: (company) => taxReconciliationParts(db, company),
    insertTaxSettings: (input) => insertTaxSettings(db, input),
    insertTaxStatement: (input) => insertTaxStatement(db, input),
    insertTaxPayment: (input) => insertTaxPayment(db, input),
    insertTaxCancel: (input) => insertTaxCancel(db, input),
  };
}
