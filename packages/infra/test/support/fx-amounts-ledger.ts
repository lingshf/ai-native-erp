// FX-04 test support: copies of the §13.6 posted ledger with the USD rate, and stand-in TRADE
// journals for the postings FX-05/06 will make.
import { randomUUID } from "node:crypto";
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll } from "vitest";
import { JournalService } from "@erp/core/application";
import { journalTools } from "../../src/storage/journals.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { addUsdRate, withRaw } from "./fx-amounts-fixture.ts";
import { fxBaselineLedger } from "./fx-fixture.ts";

/** Builds the baseline once per file; the returned function copies it (with USD) under `name`. */
export function foreignLedgers(prefix: string): (name: string) => Promise<string> {
  let directory = "";
  let source = "";
  beforeAll(async () => {
    directory = await mkdtemp(join(tmpdir(), `erp-fx04-${prefix}-`));
    source = join(directory, "baseline.sqlite");
    await fxBaselineLedger(source);
  });
  afterAll(async () => {
    if (directory) await rm(directory, { recursive: true, force: true });
  });
  return async (name) => {
    const filename = join(directory, name);
    await copyFile(source, filename);
    await withRaw(filename, addUsdRate);
    return filename;
  };
}
/** Posts a balanced TRADE journal on `date`: [account, debit, credit] per line, in major units. */
export async function postTradeJournal(
  filename: string,
  date: string,
  lines: readonly (readonly [string, string, string])[],
): Promise<void> {
  const store = createMasterDataStore({ filename });
  try {
    const journals = new JournalService(store, journalTools);
    const saved = await journals.save("DEFAULT", {
      id: randomUUID(),
      revision: 0,
      sourceRef: `FX-04-${randomUUID()}`.slice(0, 40),
      date,
      memo: "FX-04 stand-in for an FX-05/06 posting",
      kind: "normal",
      operation: "journal",
      originalId: null,
      headerDimensions: {},
      lines: lines.map(([account, debit, credit]) => ({
        account,
        debit,
        credit,
        dimensions: {},
        suspense: null,
      })),
    });
    const adapter = journals.adapter("TRADE");
    const preview = await adapter.preview("DEFAULT", saved);
    await adapter.confirm({
      company: "DEFAULT",
      draftId: saved.id,
      revision: saved.revision,
      fingerprint: preview.fingerprint,
      idempotencyKey: randomUUID(),
      confirmation: "POST",
    });
  } finally {
    await store.close();
  }
}
