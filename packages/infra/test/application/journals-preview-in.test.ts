// D863: `previewIn` is the journal preview inside a read the caller already holds; it must give
// the same plan and the same rejection as `preview` and open no read or write of its own.
import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { JournalService, MasterDataService, type MasterDataStore } from "@erp/core/application";
import type { JournalDraft } from "@erp/core/domain";
import { createSqliteStorage } from "../../src/storage/index.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { journalTools } from "../../src/storage/journals.ts";

function draft(debitAccount: string): JournalDraft {
  return {
    id: randomUUID(),
    revision: 0,
    sourceRef: `MANUAL-${randomUUID()}`,
    date: "2026-01-15",
    memo: "Capital",
    kind: "normal",
    operation: "journal",
    originalId: null,
    headerDimensions: {},
    lines: [
      { account: debitAccount, debit: "53.27", credit: "", dimensions: {}, suspense: null },
      { account: "3000", debit: "", credit: "53.27", dimensions: {}, suspense: null },
    ],
  };
}

/** The store with every `read` and `write` counted. */
function counted(store: MasterDataStore) {
  const opened = { read: 0, write: 0 };
  const wrapper = {
    ...store,
    read: (work: Parameters<MasterDataStore["read"]>[0]) => {
      opened.read += 1;
      return store.read(work);
    },
    write: (work: Parameters<MasterDataStore["write"]>[0]) => {
      opened.write += 1;
      return store.write(work);
    },
  } as MasterDataStore;
  return { store: wrapper, opened };
}

describe("journal previewIn (D863)", () => {
  let directory: string, store: ReturnType<typeof createMasterDataStore>;
  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), "erp-preview-in-"));
    const filename = join(directory, "ledger.sqlite");
    const storage = createSqliteStorage({ filename });
    try {
      await storage.migrate();
    } finally {
      await storage.close();
    }
    store = createMasterDataStore({ filename });
    await new MasterDataService(store).initialize(2026);
  });
  afterEach(async () => {
    await store?.close();
    if (directory) await rm(directory, { recursive: true, force: true });
  });

  async function both(input: JournalDraft) {
    const direct = new JournalService(store, journalTools);
    const watched = counted(store);
    const inner = new JournalService(watched.store, journalTools);
    const settle = (run: () => Promise<unknown>) =>
      run().then(
        (value) => ({ value }),
        (error: { code?: string; issue?: unknown }) => ({ code: error.code, issue: error.issue }),
      );
    const viaPreview = await settle(() => direct.preview("DEFAULT", input));
    const viaPreviewIn = await settle(() =>
      store.read((repo) => inner.previewIn(repo, "DEFAULT", input)),
    );
    return { viaPreview, viaPreviewIn, opened: watched.opened };
  }

  it("plans the same entry as preview without opening a read or write", async () => {
    const { viaPreview, viaPreviewIn, opened } = await both(draft("1000"));
    expect(viaPreview).toHaveProperty("value.fingerprint");
    expect(viaPreviewIn).toEqual(viaPreview);
    expect(opened).toEqual({ read: 0, write: 0 });
  });

  it("rejects with the same code, path and rule as preview", async () => {
    const { viaPreview, viaPreviewIn, opened } = await both(draft("9999"));
    expect(viaPreview).toHaveProperty("code", "INVALID_INPUT");
    expect(viaPreviewIn).toEqual(viaPreview);
    expect(opened).toEqual({ read: 0, write: 0 });
  });
});
