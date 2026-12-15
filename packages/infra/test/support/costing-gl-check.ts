// GL-COST-04: ledger fixtures for the general ledger check of a cost posting preview — manual
// journals on a costing ledger, and a store that counts its reads and `reportBalances` calls.
import { randomUUID } from "node:crypto";
import { CostingPostingService, JournalService } from "@erp/core/application";
import { journalTools } from "../../src/storage/journals.ts";
import type { Call } from "./fx-worker-api.ts";
import type { InventoryTestLedger } from "./inventory-ledger.ts";

/** One manual journal: `amount` ("x.xx") debited to `debit`, credited to `credit`. */
type ManualEntry = { readonly debit: string; readonly credit: string; readonly amount: string };

/** The draft of a manual journal on `day` for `entry`. */
function manualDraft(day: string, entry: ManualEntry) {
  const leg = (account: string, side: "debit" | "credit") => ({
    account,
    debit: side === "debit" ? entry.amount : "",
    credit: side === "credit" ? entry.amount : "",
    dimensions: {},
    suspense: null,
  });
  return {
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
}

/** Posts one manual journal on `day` directly on `env.store`. */
export async function postManualJournal(
  env: InventoryTestLedger,
  company: string,
  day: string,
  entry: ManualEntry,
) {
  const draft = manualDraft(day, entry);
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

/**
 * FLAKY-07: posts the same manual journal as {@link postManualJournal} through the journal HTTP
 * routes (save draft, preview, confirm), so it can share one running API with the previews.
 */
export async function postManualJournalOver(
  call: Call,
  company: string,
  day: string,
  entry: ManualEntry,
) {
  const sent = async (url: string, body: object, status: number) => {
    const reply = await call("POST", url, body);
    if (reply.status !== status) throw new Error(`${url}: ${JSON.stringify(reply.body)}`);
    return reply.body as Record<string, unknown>;
  };
  const { aiFilled: _, ...draft } = await sent(
    "/api/v1/journals/drafts",
    { company, draft: manualDraft(day, entry) },
    201,
  );
  const shown = await sent("/api/v1/journals/preview", { company, draft }, 200);
  await sent(
    "/api/v1/journals/confirm",
    {
      company,
      draftId: draft.id,
      revision: draft.revision,
      fingerprint: shown.fingerprint,
      idempotencyKey: randomUUID(),
      confirmation: "POST",
    },
    200,
  );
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
