// GL-COST-04: ledger fixtures for the general ledger check of a cost posting preview — manual
// journals on a costing ledger, and a store that counts its reads and `reportBalances` calls.
import { randomUUID } from "node:crypto";
import { CostingPostingService, JournalService } from "@erp/core/application";
import { journalTools } from "../../src/storage/journals.ts";
import type { InventoryTestLedger } from "./inventory-ledger.ts";

/** Posts one manual journal on `day`: `amount` ("x.xx") debited to `debit`, credited to `credit`. */
export async function postManualJournal(
  env: InventoryTestLedger,
  company: string,
  day: string,
  entry: { readonly debit: string; readonly credit: string; readonly amount: string },
) {
  const leg = (account: string, side: "debit" | "credit") => ({
    account,
    debit: side === "debit" ? entry.amount : "",
    credit: side === "credit" ? entry.amount : "",
    dimensions: {},
    suspense: null,
  });
  const draft = {
    id: randomUUID(),
    revision: 0,
    sourceRef: `GLCOST04-${randomUUID()}`,
    date: day,
    memo: "GL-COST-04 ledger check fixture",
    kind: "normal" as const,
    operation: "journal" as const,
    originalId: null,
    headerDimensions: {},
    lines: [leg(entry.debit, "debit"), leg(entry.credit, "credit")],
  };
  // `overApi` reopens `env.store`, so the journal service is built on the current one.
  const journals = new JournalService(env.store, journalTools);
  const saved = await journals.save(company, draft as never);
  const shown = await journals.preview(company, saved);
  await journals.confirm({
    company,
    draftId: saved.id,
    revision: saved.revision,
    fingerprint: shown.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
}

type Store = InventoryTestLedger["store"];
/** A cost posting service over `env.store` that records each read and `reportBalances` call. */
export function countingCostingService(env: InventoryTestLedger) {
  const seen = { reads: 0, writes: 0, balances: [] as unknown[][] };
  const counted = <R extends object>(repo: R): R =>
    new Proxy(repo, {
      get(target, key, receiver) {
        const value = Reflect.get(target, key, receiver);
        if (key !== "reportBalances" || typeof value !== "function") return value;
        return (...args: unknown[]) => {
          seen.balances.push(args);
          return value.apply(target, args);
        };
      },
    });
  const store = {
    read: (work: (repo: never) => Promise<unknown>) => {
      seen.reads += 1;
      return env.store.read((repo) => work(counted(repo) as never));
    },
    write: (work: (repo: never) => Promise<unknown>) => {
      seen.writes += 1;
      return env.store.write((repo) => work(counted(repo) as never));
    },
  } as unknown as Store;
  const service = new CostingPostingService(
    store,
    new JournalService(env.store, journalTools),
    journalTools,
  );
  const reset = () => {
    Object.assign(seen, { reads: 0, writes: 0, balances: [] });
  };
  return { service, seen, reset };
}
