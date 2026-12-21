// FAMA-09 (D880, D884): posts the journal samples. FA-1's company also hosts FA-3 (its cash flow
// statement) and MA-4 (its budget); MA-3's gets the DEPT dimension and its six January entries,
// leaving the allocation for the learner. FA-37 (D1304): its own accounts and steps, no budget.
import type { DimensionConfig } from "@erp/core/domain";
import {
  type JournalCycleScenario,
  fa1ServiceCycle as fa1,
  fa37EmployeeCompensation as fa37,
  ma3Allocation as ma3,
  ma4Budget as ma4,
} from "@erp/core/textbook";
import type { DimensionService } from "./dimensions.ts";
import type { BudgetService } from "./management-accounting/budgets.ts";
import {
  postTextbookJournal,
  saveTextbookAccounts,
  type TextbookLedger,
} from "./textbook-generator-ledger.ts";

export interface TextbookSegmentLedger extends TextbookLedger {
  readonly dimensions: Pick<DimensionService, "save">;
  readonly budgets: Pick<BudgetService, "saveBudget">;
}

/** A journal cycle sample's accounts, then each step marked `TEXTBOOK:<sample>:<step>`. */
async function postJournalCycle(
  ledger: TextbookLedger,
  company: string,
  sample: JournalCycleScenario,
) {
  await saveTextbookAccounts(ledger, company, sample.accounts);
  for (const { id, ...step } of sample.steps)
    await postTextbookJournal(ledger, company, {
      ...step,
      sourceRef: `TEXTBOOK:${sample.id}:${id}`,
    });
}

/** FA-1's accounts and nine steps, then MA-4's January budget. */
export async function postFa1(ledger: TextbookSegmentLedger, company: string) {
  await postJournalCycle(ledger, company, fa1);
  await ledger.budgets.saveBudget({ company, month: ma4.month, revision: 0, rows: ma4.rows });
}

/** FA-37's accounts, six payroll steps and two adjustments. */
export async function postFa37(ledger: TextbookLedger, company: string) {
  await postJournalCycle(ledger, company, fa37);
}

/** MA-3's accounts, DEPT (optional on its accounts) with its values, and steps 1–6. */
export async function postMa3(ledger: TextbookSegmentLedger, company: string) {
  const { code, name, values, accounts } = ma3.dimension;
  const span = { revision: 0, active: true, from: "2026-01-01", to: "2026-12-31" };
  const save = (config: object) =>
    ledger.dimensions.save(company, { ...span, ...config } as DimensionConfig);
  await saveTextbookAccounts(ledger, company, ma3.accounts);
  await save({ kind: "dimension", code, name });
  for (const value of values) await save({ kind: "value", dimension: code, ...value });
  for (const account of accounts)
    await save({
      ...{ kind: "structure", code: account, required: [], optional: [code], forbidden: [] },
      ...{ allowed: [], fixed: {}, conditionals: [] },
    });
  for (const { id, lines, ...step } of ma3.steps)
    await postTextbookJournal(ledger, company, {
      ...step,
      kind: "normal",
      sourceRef: `TEXTBOOK:MA-3:${id}`,
      lines: lines.map(({ value, ...line }) => ({
        ...line,
        dimensions: value ? { [code]: value } : {},
      })),
    });
}
