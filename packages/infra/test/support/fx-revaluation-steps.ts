// FX-07: revaluation steps on the FX-06 settlement ledger — closing rates, preview and confirm of
// one scope, preview and confirm of a cancel, and counts of the revaluation tables.
import { randomUUID } from "node:crypto";
import {
  DimensionService,
  FxRevaluationService,
  FxService,
  type FxRevaluationScope,
  JournalService,
} from "@erp/core/application";
import { expect } from "vitest";
import { journalTools } from "../../src/storage/journals.ts";
import { fxSettlementSteps } from "./fx-settlement-steps.ts";
import { company, fxInvoice, fxLine } from "./fx-trade-fixture.ts";
import type { InventoryTestLedger } from "./inventory-ledger.ts";
import { withReadonly } from "./trade-ledger.ts";

export const revaluationTables = [
  "fx_revaluation_runs",
  "fx_revaluation_lines",
  "fx_revaluation_journals",
  "fx_unrealized_entries",
  "journal_entries",
  "journal_line_currency",
] as const;

/** The revaluation service on the test's store, as the worker builds it. */
export const revaluationService = (env: InventoryTestLedger) =>
  new FxRevaluationService(env.store, new JournalService(env.store, journalTools), journalTools);

export function fxRevaluationSteps(env: InventoryTestLedger, options = { checkpoints: false }) {
  const steps = fxSettlementSteps(env, options);
  const service = () => revaluationService(env);
  /** A closing rate of `currency` from `validFrom`; `factor` 1 unless JPY. */
  const closing = (validFrom: string, rate: string, currency = "USD") =>
    new FxService(env.store).addRate(company, {
      type: "closing",
      currency,
      validFrom,
      rate,
      factor: currency === "JPY" ? 100 : 1,
    });
  const preview = (scope: FxRevaluationScope, revaluationDate: string) =>
    service().preview({ company, scope, revaluationDate });
  /** Previews then confirms `scope` on `revaluationDate`. */
  async function revalue(scope: FxRevaluationScope, revaluationDate: string) {
    const shown = await preview(scope, revaluationDate);
    const receipt = await service().confirm({
      company,
      scope,
      revaluationDate,
      fingerprint: shown.fingerprint,
    });
    return { preview: shown, receipt };
  }
  /** Previews then confirms the cancel of `runId` on `accountingDate`. */
  async function cancelRun(runId: string, accountingDate: string) {
    const request = { company, runId, accountingDate };
    const shown = await service().previewCancel(request);
    return service().confirmCancel({ ...request, fingerprint: shown.fingerprint });
  }
  const tableCounts = () =>
    withReadonly(env.ledger.filename, (raw) =>
      Object.fromEntries(
        revaluationTables.map((table) => [
          table,
          raw.prepare(`SELECT count(*) FROM ${table}`).pluck().get() as number,
        ]),
      ),
    );
  /** The U entries a run wrote, as [item, account, dimension key, amount]. */
  const runEntries = (runId: string) =>
    steps.rows<{ item: string; account: string; key: string; amount: number; day: string }>(
      `SELECT item_id item,pl_account account,dimension_key key,amount_acc_minor amount,
        effective_date day FROM fx_unrealized_entries WHERE source_kind='revaluation' AND source_id=?
        ORDER BY item_id,pl_account,dimension_key`,
      runId,
    );
  /** Dimension DEPT with the values `codes`, valid through 2026. */
  async function departments(codes: readonly string[]) {
    const range = { revision: 0, active: true, from: "2026-01-01", to: "2026-12-31" };
    const dimensions = new DimensionService(env.store);
    await dimensions.save(company, { ...range, kind: "dimension", code: "DEPT", name: "Dept" });
    for (const code of codes)
      await dimensions.save(company, {
        ...range,
        kind: "value",
        dimension: "DEPT",
        code,
        name: code,
      });
  }
  /** A USD receivable from C1 posted on `day` at `spot`, one line per `lines` entry. */
  async function receivable(
    day: string,
    spot: string,
    lines = [fxLine("L1", "CONSULT", "1000.00", "EXEMPT")],
  ) {
    await steps.rate(day, spot);
    const invoice = fxInvoice(day, lines, { side: "AR", party: "C1" });
    return (await steps.postFx(invoice)).receipt.documentId;
  }
  /** A manual journal on `day`: `amount` minor debited to `account`, credited to 4000. */
  async function manualJournal(day: string, account: string, amount: number) {
    const value = (amount / 100).toFixed(2);
    const leg = (code: string, debit: boolean) => ({
      account: code,
      debit: debit ? value : "",
      credit: debit ? "" : value,
      dimensions: {},
      suspense: null,
    });
    const draft = {
      id: randomUUID(),
      revision: 0,
      sourceRef: `FICTIONAL-CASH-${randomUUID()}`,
      date: day,
      memo: "FX-07 cash fixture",
      kind: "normal" as const,
      operation: "journal" as const,
      originalId: null,
      headerDimensions: {},
      lines: [leg(account, true), leg("4000", false)],
    };
    const { journals } = env.ledger;
    const saved = await journals.save(company, draft as never);
    const shown = await journals.preview(company, saved);
    return journals.confirm({
      company,
      draftId: saved.id,
      revision: saved.revision,
      fingerprint: shown.fingerprint,
      idempotencyKey: randomUUID(),
      confirmation: "POST",
    });
  }
  return {
    ...steps,
    service,
    closing,
    preview,
    revalue,
    cancelRun,
    tableCounts,
    runEntries,
    departments,
    receivable,
    manualJournal,
  };
}

/** An FxError of `reason`, with `params` when given. */
export const fxRejection = (reason: string, params: object = expect.anything()) =>
  expect.objectContaining({ reason, params });
