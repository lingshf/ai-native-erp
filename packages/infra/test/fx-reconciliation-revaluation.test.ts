// FX-07 acceptance 9 (FX-AC-15) and the cancel cutoff of acceptance 8: AP and AR reconcile after
// every step of §6.2 example 3, FX journals being trade GL; a journal whose receipt has no module
// stays other-source; a ledger without FX side-table rows keeps the pre-FX-07 predicate's result.
import { describe, expect, it } from "vitest";
import { withRaw, withoutTrigger } from "./support/fx-amounts-fixture.ts";
import { reconciled } from "./support/fx-reconciliation-checkpoints.ts";
import { fxRevaluationSteps } from "./support/fx-revaluation-steps.ts";
import { postImported } from "./support/fx-settlement-reads.ts";
import { seedFxSettlementTemplate } from "./support/fx-settlement-steps.ts";
import { company, fxInvoice, fxLine } from "./support/fx-trade-fixture.ts";
import { useInventoryLedger } from "./support/inventory-ledger.ts";

const env = useInventoryLedger("erp-fx07-reconciliation", seedFxSettlementTemplate);
const steps = fxRevaluationSteps(env);
const { closing, receivable, revalue, settle } = steps;
const reconciliation = (month: string) => env.ledger.service.reconciliation(company, month);
const control = async (month: string, account = "1300") =>
  (await reconciliation(month)).rows.find((row) => row.account === account);

/** The pre-FX-07 rule: GL and other-source (receipt module not TRADE) per control account. */
const baseline = (month: string) =>
  steps.rows<{ account: string; glMinor: number; otherSourceMinor: number }>(
    `SELECT l.account_code account,sum(l.debit_minor-l.credit_minor) glMinor,
      sum(CASE WHEN json_extract(r.result,'$.module') IS NOT 'TRADE'
        THEN l.debit_minor-l.credit_minor ELSE 0 END) otherSourceMinor
    FROM journal_lines l JOIN journal_entries j ON j.company_id=l.company_id AND j.id=l.entry_id
    LEFT JOIN receipts r ON r.company_id=j.company_id AND r.idempotency_key=j.receipt_key
    JOIN accounts a ON a.company_id=l.company_id AND a.code=l.account_code AND a.purpose='control'
    WHERE l.company_id=? AND j.accounting_date<=? GROUP BY l.account_code ORDER BY account`,
    company,
    `${month}-31`,
  );

describe("FX-07 reconciliation (acceptance 9)", () => {
  it("reconciles every step of example 3 with nothing in otherSourceMinor", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const sale = await receivable("2026-07-02", "0.9");
    expect(await reconciled(env)).toEqual({});
    await closing("2026-07-31", "0.92");
    await revalue("items", "2026-07-31");
    expect(await reconciled(env)).toEqual({});
    await closing("2026-08-31", "0.938");
    await revalue("items", "2026-08-31");
    expect(await reconciled(env)).toEqual({});
    await steps.rate("2026-09-10", "0.95");
    await settle("AR", "C1", "USD", "2026-09-10", [[sale, 40000]]);
    expect(await reconciled(env)).toEqual({});
  });

  it("keeps a journal whose receipt has no module in otherSourceMinor", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const sale = await receivable("2026-07-02", "0.9");
    await steps.unrealized(sale, "6611", 5000, "2026-07-31");
    const stripped = await withRaw(env.ledger.filename, (db) =>
      withoutTrigger(db, "receipts_no_update", () =>
        db
          .prepare(`UPDATE receipts SET result=json_remove(result,'$.module') WHERE idempotency_key
            IN(SELECT receipt_key FROM journal_entries WHERE memo='FX-06 U fixture')`)
          .run(),
      ),
    );
    expect(stripped.changes).toBe(1);
    expect(await reconciled(env)).toEqual({ 1300: 5000 });
  });

  it("matches the pre-FX-07 result on a ledger without FX side-table rows", async () => {
    const eur = fxInvoice("2026-07-02", [fxLine("L1", "CONSULT", "100.00", "EXEMPT")], {
      side: "AR",
      party: "C1",
      currency: "EUR",
    });
    await steps.postFx(eur);
    const leg = (account: string, debit: string, credit: string) => ({
      account,
      debit,
      credit,
      dimensions: {},
      suspense: null,
    });
    await postImported(env, "2026-07-03", [leg("1300", "15.00", ""), leg("4000", "", "15.00")]);
    expect(await steps.tableCounts()).toMatchObject({
      fx_revaluation_runs: 0,
      fx_unrealized_entries: 0,
      journal_line_currency: 0,
    });
    const rows = (await reconciliation("2026-07")).rows.filter((row) => row.glMinor !== 0);
    expect(
      rows.map(({ account, glMinor, otherSourceMinor }) => ({
        account,
        glMinor,
        otherSourceMinor,
      })),
    ).toEqual(await baseline("2026-07"));
    expect(rows).toMatchObject([
      { account: "1300", otherSourceMinor: 1500, differenceMinor: 1500 },
    ]);
  });
});

describe("FX-07 cancel cutoff (acceptance 8)", () => {
  it("includes the revaluation before the cancel date C and not from C on", async () => {
    await steps.saveSettings(1, "2026-07-01");
    await receivable("2026-07-02", "0.9");
    await closing("2026-07-31", "0.92");
    const { receipt } = await revalue("items", "2026-07-31");
    await steps.cancelRun(receipt.runId as string, "2026-08-01");
    expect(await control("2026-07")).toMatchObject({ glMinor: 92000, differenceMinor: 0 });
    expect(await control("2026-08")).toMatchObject({ glMinor: 90000, differenceMinor: 0 });
  });
});
