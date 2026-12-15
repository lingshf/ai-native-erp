import { StorageError } from "@erp/core/application/storage";
import { tradeConfigSchema } from "@erp/core/contracts/trade-master";
import { addTradeDays, checkedTradePercent, type TradeConfig } from "@erp/core/domain";
import { fxRevaluationObjects } from "./fx-unrealized-storage-migration.ts";
import { migrationFile } from "./migration-files.ts";
import type { Connection } from "./types.ts";
import { schemaFingerprint } from "./schema.ts";
import { refreshTradeOrderInvoicing } from "./trade-documents.ts";

const baseNames = [
  ...["audit", "books", "companies", "receipts", "schema_migrations", "tenants"].map(
    (name) => `table:${name}`,
  ),
  ...["audit_no_delete", "audit_no_update", "receipts_no_delete", "receipts_no_update"].map(
    (name) => `trigger:${name}`,
  ),
];
const masterNames = [
  ...["ledger_companies", "accounts", "periods", "config_history"].map((name) => `table:${name}`),
  "index:config_history_at",
  "trigger:config_history_no_update",
  "trigger:config_history_no_delete",
];
const dimensionNames = [
  ...[
    "dimensions",
    "dimension_values",
    "dimension_defaults",
    "dimension_derivations",
    "dimension_structures",
    "dimension_balances",
    "dimension_history",
  ].map((name) => `table:${name}`),
  "trigger:dimension_history_no_update",
  "trigger:dimension_history_no_delete",
];
const journalNames = [
  ...[
    "journal_drafts",
    "journal_entries",
    "journal_lines",
    "journal_seals",
    "journal_corrections",
  ].map((name) => `table:${name}`),
  ...[
    "receipts_idempotency",
    "receipts_source",
    "receipts_journal_company",
    "journal_lines_period_account",
    "journal_entries_page",
    "journal_entries_recent",
  ].map((name) => `index:${name}`),
  "view:audit_log",
  "trigger:journal_seal_balance",
  "trigger:journal_lines_sealed",
  ...["journal_entries", "journal_lines", "journal_seals", "journal_corrections"].flatMap(
    (name) => [`trigger:${name}_no_update`, `trigger:${name}_no_delete`],
  ),
];
const quoteNames = ["trade_quotes", "trade_quote_lines", "trade_quote_conversions"].flatMap(
  (name) => [`table:${name}`, `trigger:${name}_no_update`, `trigger:${name}_no_delete`],
);
const businessNames = [
  ...[
    "business_services",
    "business_parties",
    "posting_rules",
    "business_config_history",
    "business_events",
    "business_event_journals",
    "statistics_facts",
    "business_clearing_links",
    "transfer_queue",
  ].map((name) => `table:${name}`),
  ...["business_event_cancel", "journal_lines_open_items", "transfer_queue_status_created"].map(
    (name) => `index:${name}`,
  ),
  ...["transfer_queue_source", "transfer_queue_transition", "transfer_queue_no_delete"].map(
    (name) => `trigger:${name}`,
  ),
  ...[
    "business_config_history",
    "business_events",
    "business_event_journals",
    "statistics_facts",
    "business_clearing_links",
  ].flatMap((name) => [`trigger:${name}_no_update`, `trigger:${name}_no_delete`]),
];
const filenames = [
  "001-storage.sql",
  "002-master-data.sql",
  "003-dimensions.sql",
  "004-journals.sql",
  "005-business-events.sql",
  "006-reports.sql",
  "007-period-close.sql",
  "008-journal-dates.sql",
  "009-trade-master.sql",
  "010-trade-documents.sql",
  "011-trade-settlements.sql",
  "012-trade-adjustments.sql",
  "013-trade-reporting.sql",
  "014-legacy-import.sql",
  "015-legacy-reconciliation.sql",
  "016-trade-report-capacity.sql",
  "017-trade-order-filters.sql",
  "018-trade-invoice-filters.sql",
  "019-trade-order-invoicing.sql",
  "020-trade-order-invoicing-credits.sql",
  "021-inventory.sql",
  "022-trade-quotes.sql",
  "023-inventory-returns.sql",
  "024-tax-settlement.sql",
  "025-fx-rates.sql",
  "026-fx-amounts.sql",
  "027-inventory-counts.sql",
  "028-fx-revaluation.sql",
  "029-inventory-count-zero-cost.sql",
  "030-fx-unrealized-storage.sql",
  "031-company-sandbox.sql",
  "032-account-cash-flow-class.sql",
  "033-budgets.sql",
  "034-ai-document-origins.sql",
  "035-open-item-month-balances.sql",
  "036-costing-postings.sql",
  "037-bank-statements.sql",
  "038-deferral-schedules.sql",
  "039-accruals.sql",
];
export const quoteMigrationVersion = filenames.indexOf("022-trade-quotes.sql") + 1;
export const inventoryMigrationVersion = filenames.indexOf("021-inventory.sql") + 1;
export const returnsMigrationVersion = filenames.indexOf("023-inventory-returns.sql") + 1;
export const taxMigrationVersion = filenames.indexOf("024-tax-settlement.sql") + 1;
export const fxMigrationVersion = filenames.indexOf("025-fx-rates.sql") + 1;
export const fxAmountsMigrationVersion = filenames.indexOf("026-fx-amounts.sql") + 1;
export const countsMigrationVersion = filenames.indexOf("027-inventory-counts.sql") + 1;
export const fxRevaluationMigrationVersion = filenames.indexOf("028-fx-revaluation.sql") + 1;
export const fxUnrealizedStorageMigrationVersion =
  filenames.indexOf("030-fx-unrealized-storage.sql") + 1;
export const companySandboxMigrationVersion = filenames.indexOf("031-company-sandbox.sql") + 1;
/** Schema objects migration 031 adds. */
export const companySandboxNames: readonly string[] = ["trigger:ledger_companies_sandbox_fixed"];
/** Migration 032 only adds the nullable `accounts.cash_flow_class` column (D843), no schema objects. */
export const cashFlowClassMigrationVersion =
  filenames.indexOf("032-account-cash-flow-class.sql") + 1;
export const budgetMigrationVersion = filenames.indexOf("033-budgets.sql") + 1;
/** Schema objects migration 033 adds (FAMA-08). */
export const budgetNames: readonly string[] = ["table:ma_budget_months", "table:ma_budget_lines"];
export const aiOriginMigrationVersion = filenames.indexOf("034-ai-document-origins.sql") + 1;
/** Schema objects migration 034 adds (AI-10); it also adds the column `journal_drafts.ai_filled`. */
export const aiOriginNames: readonly string[] = [
  "table:ai_document_origins",
  "trigger:ai_document_origins_no_update",
  "trigger:ai_document_origins_no_delete",
];
export const ageingCacheMigrationVersion =
  filenames.indexOf("035-open-item-month-balances.sql") + 1;
/** Schema objects migration 035 adds (PERF-AGE, D871). */
export const ageingCacheNames: readonly string[] = [
  "table:open_item_month_balances",
  "view:open_item_action_changes",
  ...["opening", "settlement", "action"].map(
    (event) => `trigger:open_item_month_balances_${event}`,
  ),
];
export const costingPostingMigrationVersion = filenames.indexOf("036-costing-postings.sql") + 1;
const costingPostingTables = [
  "costing_posting_runs",
  "costing_posting_lines",
  "costing_posting_journals",
];
/** Schema objects migration 036 adds (GL-COST-01, D1049 ⑤). */
export const costingPostingNames: readonly string[] = [
  ...costingPostingTables.map((name) => `table:${name}`),
  "index:costing_posting_runs_date",
  ...costingPostingTables.flatMap((name) => [
    `trigger:${name}_no_update`,
    `trigger:${name}_no_delete`,
  ]),
];
export const bankStatementMigrationVersion = filenames.indexOf("037-bank-statements.sql") + 1;
const bankStatementTables = [
  "bank_accounts",
  "bank_statements",
  "bank_statement_lines",
  "bank_adjustments",
  "bank_adjustment_reversals",
  "bank_matches",
  "bank_match_events",
  "bank_statement_events",
];
/** Schema objects migration 037 adds (FG26, D1178). */
export const bankStatementNames: readonly string[] = [
  ...bankStatementTables.map((name) => `table:${name}`),
  "index:bank_statements_account_start",
  "index:bank_matches_journal_line",
  "index:bank_matches_statement_line",
  "view:bank_valid_matches",
  "trigger:bank_matches_one_valid",
  "trigger:bank_match_events_no_bank_entry",
  ...bankStatementTables.flatMap((name) => [
    `trigger:${name}_no_update`,
    `trigger:${name}_no_delete`,
  ]),
];
export const deferralScheduleMigrationVersion = filenames.indexOf("038-deferral-schedules.sql") + 1;
const deferralScheduleTables = [
  "deferral_schedules",
  "deferral_schedule_lines",
  "deferral_postings",
  "deferral_reversals",
];
/** Schema objects migration 038 adds (FG32-A, D1197). */
export const deferralScheduleNames: readonly string[] = [
  ...deferralScheduleTables.map((name) => `table:${name}`),
  "index:deferral_schedules_created",
  "index:deferral_schedules_source",
  "trigger:deferral_postings_attempt",
  ...deferralScheduleTables.flatMap((name) => [
    `trigger:${name}_no_update`,
    `trigger:${name}_no_delete`,
  ]),
];
export const accrualMigrationVersion = filenames.indexOf("039-accruals.sql") + 1;
const accrualTables = ["accruals", "accrual_settlements"];
/** Schema objects migration 039 adds (FG32-B, D1208). */
export const accrualNames: readonly string[] = [
  ...accrualTables.map((name) => `table:${name}`),
  "index:accruals_created",
  "index:accruals_period_name",
  "index:accruals_reversal_date",
  "trigger:accrual_settlements_source",
  ...accrualTables.flatMap((name) => [`trigger:${name}_no_update`, `trigger:${name}_no_delete`]),
];
const fxRevaluationVersions = {
  revaluation: fxRevaluationMigrationVersion,
  unrealizedStorage: fxUnrealizedStorageMigrationVersion,
};
// Migrations that rebuild referenced parent tables (design/inventory-design.md §7, §15.4 D700, §16.7 D758).
const rebuiltParentTables = new Map([
  ["021-inventory.sql", ["trade_products"]],
  ["023-inventory-returns.sql", ["inventory_movements"]],
  ["027-inventory-counts.sql", ["trade_products", "inventory_movements"]],
  ["029-inventory-count-zero-cost.sql", ["inventory_movements"]],
]);
const inventoryNames = [
  ...["inventory_movements", "inventory_layers", "inventory_consumptions"].map(
    (name) => `table:${name}`,
  ),
  "index:inventory_movements_product_date",
  "index:inventory_movements_document",
  "index:inventory_layers_open",
  ...[
    "inventory_movements_stock_product",
    "inventory_movements_reversal_source",
    "inventory_layers_receipt",
    "inventory_layers_remaining_only",
    "inventory_layers_no_delete",
    ...["inventory_movements", "inventory_consumptions"].flatMap((name) => [
      `${name}_no_update`,
      `${name}_no_delete`,
    ]),
    "inventory_consumptions_issue",
  ].map((name) => `trigger:${name}`),
];
const returnsNames = [
  "index:inventory_movements_credit",
  "index:inventory_movements_source",
  "trigger:inventory_movements_return_source",
];
const countTables = ["inventory_counts", "inventory_count_lines", "inventory_count_events"];
export const countsNames = [
  ...countTables.map((name) => `table:${name}`),
  "index:inventory_movements_count",
  ...[
    ...countTables.flatMap((name) => [`${name}_no_update`, `${name}_no_delete`]),
    ...["inventory_count_lines_open", "inventory_count_events_decision"],
    ...["inventory_count_events_cancel", "inventory_movements_count_product"],
    "inventory_movements_count_event",
  ].map((name) => `trigger:${name}`),
];
const taxTables = [
  "tax_settlement_settings",
  "tax_position_events",
  "tax_statement_lines",
  "tax_statement_details",
];
export const taxNames = [
  "index:journal_entries_tax_date",
  ...[...taxTables, "tax_detail_claims"].map((name) => `table:${name}`),
  ...taxTables.flatMap((name) => [`trigger:${name}_no_update`, `trigger:${name}_no_delete`]),
  ...["tax_detail_claims_no_update", "tax_detail_claims_release", "tax_position_events_cancel"].map(
    (name) => `trigger:${name}`,
  ),
];
// currencies has no _no_update trigger: currencies_deactivate_only allows exactly active 1→0.
const fxTables = ["currencies", "fx_rates", "account_currencies", "fx_settings"];
export const fxNames = [
  ...fxTables.map((name) => `table:${name}`),
  ...fxTables.map((name) => `trigger:${name}_no_delete`),
  ...fxTables.slice(1).map((name) => `trigger:${name}_no_update`),
  ...[
    "currencies_deactivate_only",
    "fx_rates_foreign_only",
    "account_currencies_foreign_only",
    "account_currencies_unused",
  ].map((name) => `trigger:${name}`),
];
const fxAmountTables = [
  "fx_document_amounts",
  "fx_document_line_amounts",
  "fx_item_amounts",
  "fx_settlement_amounts",
  "fx_action_item_amounts",
  "fx_unrealized_entries",
  "journal_line_currency",
];
export const fxAmountsNames = [
  ...fxAmountTables.map((name) => `table:${name}`),
  "index:journal_line_currency_account",
  ...fxAmountTables.flatMap((name) => [`trigger:${name}_no_update`, `trigger:${name}_no_delete`]),
  ...[
    "fx_document_amounts_currency",
    "fx_document_amounts_rate",
    "fx_item_amounts_currency",
    "fx_item_amounts_rate",
    "fx_settlement_amounts_currency",
    "fx_settlement_amounts_rate",
    "fx_unrealized_entries_foreign_item",
    "journal_line_currency_line",
  ].map((name) => `trigger:${name}`),
];
const fxRevaluationTables = [
  "fx_revaluation_runs",
  "fx_revaluation_lines",
  "fx_revaluation_journals",
];
export const fxRevaluationNames = [
  ...fxRevaluationTables.map((name) => `table:${name}`),
  "index:fx_revaluation_runs_scope_date",
  "index:fx_revaluation_lines_object",
  ...fxRevaluationTables.flatMap((name) => [
    `trigger:${name}_no_update`,
    `trigger:${name}_no_delete`,
  ]),
];
// TORD-06 / TINV-09: migrations after which every stored order invoicing status is recomputed.
const invoicingBackfills = new Set([
  "019-trade-order-invoicing.sql",
  "020-trade-order-invoicing-credits.sql",
]);
export const latestMigrationVersion = filenames.length;
export { normalizeMigration } from "./migration-files.ts";

async function recoverLegacyTradeTerms(connection: Connection) {
  // 010 has no invoice-to-config revision pointer. Per-object revisions prove
  // chain completeness, not invoice order. Persisted dates exclude impossible
  // terms; the remaining candidates must agree on discount semantics.
  const documents = await connection.query(
    "SELECT d.company_id,d.document_id,d.party_id,d.document_date,i.due_date,i.discount_date FROM trade_documents d LEFT JOIN open_items i ON i.company_id=d.company_id AND i.item_id=d.document_id ORDER BY d.company_id,d.document_id",
  );
  if (documents.length === 0) return [];
  const histories = await connection.query(
    "SELECT company_id,kind,config_key,revision,snapshot FROM trade_config_history WHERE kind IN ('tradeParty','tradeTerms') ORDER BY company_id,kind,config_key,revision",
  );
  const current = await connection.query(
    "SELECT company_id,'tradeParty' AS kind,code,revision FROM trade_parties UNION ALL SELECT company_id,'tradeTerms' AS kind,code,revision FROM trade_terms",
  );
  const key = (company: unknown, kind: unknown, code: unknown) =>
    JSON.stringify([company, kind, code]);
  const revisions = new Map(
    current.map((row) => [key(row.company_id, row.kind, row.code), Number(row.revision)]),
  );
  const chains = new Map<string, TradeConfig[] | null>();
  for (const row of histories) {
    const id = key(row.company_id, row.kind, row.config_key);
    if (chains.get(id) === null) continue;
    const chain = chains.get(id) ?? [];
    let value: unknown;
    try {
      value = JSON.parse(String(row.snapshot));
    } catch {
      chains.set(id, null);
      continue;
    }
    const parsed = tradeConfigSchema.safeParse(value);
    if (
      !parsed.success ||
      parsed.data.kind !== row.kind ||
      parsed.data.code !== row.config_key ||
      parsed.data.revision !== Number(row.revision) ||
      parsed.data.revision !== chain.length + 1
    ) {
      chains.set(id, null);
      continue;
    }
    chain.push(parsed.data);
    chains.set(id, chain);
  }
  const complete = (company: unknown, kind: string, code: string) => {
    const id = key(company, kind, code);
    const chain = chains.get(id);
    return chain && chain.length === revisions.get(id) ? chain : null;
  };
  const restored: {
    company: string;
    itemId: string;
    discountPercent: string;
    allowPartialDiscount: boolean;
  }[] = [];
  const affectedInvoices: { company: string; documentId: string; reason: string }[] = [];
  for (const document of documents) {
    if (
      typeof document.company_id !== "string" ||
      typeof document.document_id !== "string" ||
      typeof document.party_id !== "string"
    )
      throw new StorageError("SCHEMA_MISMATCH");
    const party = complete(document.company_id, "tradeParty", document.party_id);
    const semantics = new Map<string, { discountPercent: string; allowPartialDiscount: boolean }>();
    let missing = !party;
    const termCodes = new Set<string>();
    for (const revision of party ?? []) {
      if (revision.kind !== "tradeParty") throw new StorageError("SCHEMA_MISMATCH");
      termCodes.add(revision.data.terms);
    }
    for (const code of termCodes) {
      const terms = complete(document.company_id, "tradeTerms", code);
      if (!terms) missing = true;
      for (const term of terms ?? []) {
        if (term.kind !== "tradeTerms") throw new StorageError("SCHEMA_MISMATCH");
        if (
          typeof document.document_date !== "string" ||
          addTradeDays(document.document_date, term.data.dueDays) !== document.due_date ||
          addTradeDays(document.document_date, term.data.discountDays) !== document.discount_date
        )
          continue;
        const { discountPercent, allowPartialDiscount } = term.data;
        semantics.set(
          `${checkedTradePercent(discountPercent, "discountPercent")}|${allowPartialDiscount}`,
          { discountPercent, allowPartialDiscount },
        );
      }
    }
    if (missing || semantics.size !== 1) {
      affectedInvoices.push({
        company: document.company_id,
        documentId: document.document_id,
        reason: missing
          ? "missingHistory"
          : semantics.size === 0
            ? "noMatchingTerms"
            : "ambiguousTerms",
      });
      continue;
    }
    const terms = semantics.values().next().value;
    if (!terms) throw new StorageError("SCHEMA_MISMATCH");
    restored.push({ company: document.company_id, itemId: document.document_id, ...terms });
  }
  if (affectedInvoices.length) {
    const error = new StorageError("CONFLICT");
    error.message = `Cannot prove original invoice discount terms from revision history: ${JSON.stringify(affectedInvoices)}`;
    throw error;
  }
  return restored;
}

function same(actual: readonly string[], expected: readonly string[]): boolean {
  return JSON.stringify([...actual].sort()) === JSON.stringify([...expected].sort());
}

export async function inspectSchema(
  connection: Pick<Connection, "query">,
  allowOutdated: boolean,
): Promise<number> {
  const rows = await connection.query(
    "SELECT name,type FROM sqlite_schema WHERE name NOT GLOB 'sqlite_*'",
  );
  const names = rows.map((row) => `${row.type}:${row.name}`);
  if (names.length === 0 && allowOutdated) return 0;
  if (!names.includes("table:schema_migrations")) {
    throw new StorageError("SCHEMA_MISMATCH");
  }
  const versions = await connection.query("SELECT * FROM schema_migrations ORDER BY version");
  const latest = versions.length;
  if (
    latest < 1 ||
    latest > filenames.length ||
    (!allowOutdated && latest !== filenames.length) ||
    !same(names, [
      ...baseNames,
      ...(latest >= 2 ? masterNames : []),
      ...(latest >= 3 ? dimensionNames : []),
      ...(latest >= 4 ? journalNames : []),
      ...(latest >= 5 ? businessNames : []),
      ...(latest >= 6
        ? [
            "index:journal_lines_ledger_account",
            "index:journal_entries_ledger_date",
            "index:journal_lines_report_totals",
          ]
        : []),
      ...(latest >= 7
        ? [
            "table:period_closes",
            "table:period_closing_journals",
            "trigger:period_closes_no_update",
            "trigger:period_closes_no_delete",
            "trigger:period_closing_journals_no_update",
            "trigger:period_closing_journals_no_delete",
            "trigger:period_closing_journals_source",
            "trigger:period_close_seal",
          ]
        : []),
      ...(latest >= 8 ? ["trigger:journal_entries_dates"] : []),
      ...(latest >= 9
        ? [
            ...[
              "trade_terms",
              "trade_profiles",
              "trade_tax_codes",
              "trade_parties",
              "trade_products",
              "trade_config_history",
            ].map((name) => `table:${name}`),
            ...[
              "trade_terms_name",
              "trade_profiles_name",
              "trade_tax_codes_name",
              "trade_parties_name",
              "trade_products_name",
              "trade_config_history_at",
            ].map((name) => `index:${name}`),
            "trigger:trade_config_history_no_update",
            "trigger:trade_config_history_no_delete",
          ]
        : []),
      ...(latest >= 10
        ? [
            ...[
              "trade_orders",
              "trade_order_lines",
              "trade_documents",
              "trade_document_lines",
              "open_items",
              "settlements",
            ].map((name) => `table:${name}`),
            ...[
              "trade_documents_external",
              "trade_documents_company",
              "trade_document_lines_order",
              "open_items_party_due",
              "settlements_item",
            ].map((name) => `index:${name}`),
            "trigger:open_items_no_delete",
            "trigger:open_items_balance_only",
            ...[
              "trade_orders",
              "trade_order_lines",
              "trade_documents",
              "trade_document_lines",
              "settlements",
            ].flatMap((name) => [`trigger:${name}_no_update`, `trigger:${name}_no_delete`]),
          ]
        : []),
      ...(latest >= 11
        ? [
            "table:trade_payments",
            "table:trade_invoice_terms",
            "trigger:trade_invoice_terms_no_update",
            "trigger:trade_invoice_terms_no_delete",
            "trigger:trade_payments_no_update",
            "trigger:trade_payments_no_delete",
            "trigger:settlements_payment_source",
            "index:open_items_due_page",
          ]
        : []),
      ...(latest >= 13 ? ["index:trade_actions_reporting", "index:open_items_reporting"] : []),
      ...(latest >= 12
        ? [
            "trigger:trade_documents_item_source",
            "index:trade_actions_undo",
            "index:trade_documents_order_events",
            "index:trade_action_items_item",
            "index:trade_credit_lines_source",
            "table:trade_control_segments",
            "trigger:trade_control_segments_no_delete",
            "trigger:trade_control_segments_balance_only",
            ...[
              "trade_item_sources",
              "trade_actions",
              "trade_action_items",
              "trade_credit_lines",
            ].flatMap((name) => [
              `table:${name}`,
              `trigger:${name}_no_update`,
              `trigger:${name}_no_delete`,
            ]),
          ]
        : []),
      ...(latest >= filenames.indexOf("014-legacy-import.sql") + 1
        ? [
            "table:legacy_import_runs",
            "table:legacy_refs",
            "index:legacy_refs_target",
            "index:journal_lines_entry_period",
            "table:write_seq",
            "trigger:journal_entries_import",
          ]
        : []),
      ...(latest >= 15
        ? [
            "table:legacy_reconciliations",
            "trigger:legacy_reconciliation_baseline",
            "trigger:legacy_reconciliation_no_replace",
            "trigger:legacy_reconciliation_no_delete",
          ]
        : []),
      ...(latest >= 16 ? ["index:settlements_report"] : []),
      ...(latest >= 17 ? ["index:trade_orders_party"] : []),
      ...(latest >= 18 ? ["index:trade_documents_party"] : []),
      ...(latest >= 19
        ? [
            "table:trade_order_invoicing",
            "index:trade_order_invoicing_status",
            "trigger:trade_order_invoicing_no_delete",
            "trigger:trade_order_invoicing_status_only",
            "trigger:trade_orders_invoicing_seed",
          ]
        : []),
      ...(latest >= inventoryMigrationVersion ? inventoryNames : []),
      ...(latest >= quoteMigrationVersion ? quoteNames : []),
      ...(latest >= returnsMigrationVersion ? returnsNames : []),
      ...(latest >= taxMigrationVersion ? taxNames : []),
      ...(latest >= fxMigrationVersion ? fxNames : []),
      ...(latest >= fxAmountsMigrationVersion ? fxAmountsNames : []),
      ...(latest >= countsMigrationVersion ? countsNames : []),
      ...fxRevaluationObjects(latest, fxRevaluationVersions, fxRevaluationNames),
      ...(latest >= companySandboxMigrationVersion ? companySandboxNames : []),
      ...(latest >= budgetMigrationVersion ? budgetNames : []),
      ...(latest >= aiOriginMigrationVersion ? aiOriginNames : []),
      ...(latest >= ageingCacheMigrationVersion ? ageingCacheNames : []),
      ...(latest >= costingPostingMigrationVersion ? costingPostingNames : []),
      ...(latest >= bankStatementMigrationVersion ? bankStatementNames : []),
      ...(latest >= deferralScheduleMigrationVersion ? deferralScheduleNames : []),
      ...(latest >= accrualMigrationVersion ? accrualNames : []),
    ])
  )
    throw new StorageError("SCHEMA_MISMATCH");
  for (const [index, version] of versions.entries()) {
    const { checksum } = await migrationFile(filenames[index]);
    if (
      (version.version !== index + 1 && version.version !== BigInt(index + 1)) ||
      version.dialect !== "sqlite" ||
      version.checksum !== checksum
    )
      throw new StorageError("SCHEMA_MISMATCH");
  }
  if (versions[latest - 1].schema_fingerprint !== (await schemaFingerprint(connection)))
    throw new StorageError("SCHEMA_MISMATCH");
  return latest;
}

// TORD-06: 019 seeds every order as 'none'; orders with any order-linked invoice line are then
// recomputed through the same code the posting transaction uses (exact decimal → micros). TINV-09:
// 020 reruns it so stored statuses count credit notes; rerunning writes the same result.
async function backfillOrderInvoicing(connection: Connection) {
  const rows = await connection.query(
    "SELECT DISTINCT company_id,order_id FROM trade_document_lines WHERE order_id IS NOT NULL ORDER BY company_id,order_id",
  );
  const byCompany = new Map<string, string[]>();
  for (const row of rows) {
    if (typeof row.company_id !== "string" || typeof row.order_id !== "string")
      throw new StorageError("SCHEMA_MISMATCH");
    const list = byCompany.get(row.company_id) ?? [];
    list.push(row.order_id);
    byCompany.set(row.company_id, list);
  }
  for (const [company, orderIds] of byCompany)
    await refreshTradeOrderInvoicing(connection, company, orderIds);
}

// INV-01a: migrations run inside BEGIN IMMEDIATE with foreign keys on (sqlite.ts, core.ts), where
// PRAGMA foreign_keys=OFF is ignored. Rebuilding a referenced parent therefore runs with deferred
// foreign keys; afterwards the parent and every table referencing it must check clean, otherwise
// the whole migration transaction is rolled back. Setting defer_foreign_keys (either way) discards
// the deferred violations counted so far (SQLite 3.53.4 of better-sqlite3 13.0.3), so the checks
// run before the reset. They cover all the script can violate: it only writes rows of the rebuilt
// table, and statements before it ran with immediate checks. The reset is explicit because SQLite
// only clears the pragma at COMMIT, and every later pending migration runs in this same transaction.
// A self-referencing parent (inventory_movements) is its own child; the Set checks it once.
async function rebuildingParents(
  connection: Connection,
  parents: string[],
  run: () => Promise<void>,
) {
  await connection.query("PRAGMA defer_foreign_keys=ON");
  await run();
  const children = await connection.query(
    `SELECT DISTINCT m.name FROM sqlite_schema m, pragma_foreign_key_list(m.name) f WHERE m.type='table' AND f."table" IN (${parents.map(() => "?").join(",")}) ORDER BY m.name`,
    parents,
  );
  for (const table of new Set([...parents, ...children.map((row) => String(row.name))])) {
    const violations = await connection.query(`PRAGMA foreign_key_check("${table}")`);
    if (violations.length) throw new StorageError("SCHEMA_MISMATCH");
  }
  await connection.query("PRAGMA defer_foreign_keys=OFF");
}

export async function migrateConnection(connection: Connection): Promise<void> {
  const applied = await inspectSchema(connection, true);
  for (let index = applied; index < filenames.length; index++) {
    const current = await migrationFile(filenames[index]);
    const legacyTerms =
      filenames[index] === "011-trade-settlements.sql"
        ? await recoverLegacyTradeTerms(connection)
        : [];
    const parents = rebuiltParentTables.get(filenames[index]);
    if (parents) await rebuildingParents(connection, parents, () => connection.script(current.sql));
    else await connection.script(current.sql);
    for (const terms of legacyTerms)
      await connection.query(
        "INSERT INTO trade_invoice_terms(company_id,item_id,discount_percent,allow_partial_discount) VALUES(?,?,?,?)",
        [terms.company, terms.itemId, terms.discountPercent, terms.allowPartialDiscount ? 1 : 0],
      );
    if (invoicingBackfills.has(filenames[index])) await backfillOrderInvoicing(connection);
    const fingerprint = await schemaFingerprint(connection);
    await connection.query(
      "INSERT INTO schema_migrations(version,dialect,checksum,schema_fingerprint) VALUES(?,?,?,?)",
      [index + 1, "sqlite", current.checksum, fingerprint],
    );
  }
  await inspectSchema(connection, false);
}
