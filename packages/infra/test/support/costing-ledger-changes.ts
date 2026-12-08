// GL-COST-01, AI-22: the ledger changes a recorded costing run must survive, shared by the cost
// posting ledger steps and the costingRun interpretation tests.
import { MasterDataService, PeriodCloseService } from "@erp/core/application";
import type { AccountInput } from "@erp/core/domain";
import { journalTools } from "../../src/storage/journals.ts";

type LedgerStore = ConstructorParameters<typeof PeriodCloseService>[0] &
  ConstructorParameters<typeof MasterDataService>[0];

/** Saves account `code` of `company` with `patch` applied, at its current revision. */
export async function changeCostingAccount(
  store: LedgerStore,
  company: string,
  code: string,
  patch: Partial<AccountInput>,
) {
  const master = new MasterDataService(store);
  const { builtin: _, revision, ...account } = await master.account(company, code);
  await master.saveAccount(company, { ...account, ...patch }, revision);
}

/** Closes every month of 2026 up to and including `month`, in order. */
export async function closeCostingPeriod(store: LedgerStore, company: string, month: string) {
  const closing = new PeriodCloseService(store, journalTools);
  const periods = await new MasterDataService(store).periods(company, { limit: 12 });
  for (const period of periods.items.filter((item) => item.month <= month)) {
    const command = {
      company,
      month: period.month,
      revision: period.revision,
      commandId: journalTools.id(),
    };
    const { fingerprint } = await closing.preview(command);
    await closing.confirm({ ...command, fingerprint, confirmation: "CLOSE" });
  }
}
