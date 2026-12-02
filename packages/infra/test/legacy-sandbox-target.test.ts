// FAMA-02a (D842): executeLegacyImport refuses a target that holds a sandbox company of the plan,
// read-only and before any write, on a fresh runtime ledger and on the resume path.
import assert from "node:assert/strict";
import { readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import Database from "better-sqlite3";
import { MasterDataService } from "@erp/core/application";
import { afterEach, test } from "vitest";
import type { ImportChoices } from "../src/legacy/import-plan.ts";
import { LegacyImportSnapshot } from "../src/legacy/import-plan.ts";
import { createSqliteStorage } from "../src/storage/index.ts";
import { executeLegacyImport } from "../src/storage/legacy-import.ts";
import { createMasterDataStore } from "../src/storage/master-data.ts";
import {
  snapshotCompanyDb,
  trackSqliteConnections,
  writesBetween,
} from "./support/company-db-snapshot.ts";
import { legacyFixture, openingItemsFile } from "./support/legacy-fixture.mjs";

const choices: ImportChoices = {
  drafts: "import-as-draft",
  receipts: "archive-only",
  "source-events": "archive-only",
  "transfer-queue": "archive-only",
  seals: "archive-only",
  audit: "archive-only",
};
const injected = "injected sandbox read failure";
const sandboxTarget = { code: "CONFLICT", reason: "SANDBOX_TARGET", companies: ["F"] };
let tracking: { stop(): void } | undefined;
afterEach(() => {
  tracking?.stop();
  tracking = undefined;
});

function run(f, target: string, hooks = {}, { withOpeningItems = true } = {}) {
  const openingItems = withOpeningItems ? openingItemsFile() : undefined;
  const snapshot = new LegacyImportSnapshot(f.target, f.manifest);
  f.readers.push(snapshot);
  return executeLegacyImport(snapshot, { target, choices, batchLines: 4, openingItems }, hooks);
}

/**
 * Records whether each connection the code opens on `target` is read-only. The import closes its
 * connection before returning, so this is sampled while open, not from a closed total_changes().
 * `failSandboxRead` makes the sandbox-flag query on the target throw (fault injection).
 */
function watchTargetConnections(target: string, { failSandboxRead = false } = {}) {
  const file = realpathSync(target),
    prepare = Database.prototype.prepare,
    modes = new Map<Database.Database, boolean>();
  Database.prototype.prepare = function (this: Database.Database, ...args: [string]) {
    if (realpathSync(this.name) === file) {
      modes.set(this, this.readonly);
      if (failSandboxRead && args[0].includes("WHERE sandbox=1")) throw Error(injected);
    }
    return prepare.apply(this, args);
  } as typeof prepare;
  return {
    stop() {
      Database.prototype.prepare = prepare;
      return { opened: modes.size, writable: [...modes.values()].filter((ro) => !ro).length };
    },
  };
}

/** Sets company F's flag behind the immutability trigger, leaving schema and counters as they were. */
function forceSandbox(target: string, sandbox: 0 | 1) {
  const db = new Database(target);
  try {
    const trigger = db
      .prepare("SELECT sql FROM sqlite_schema WHERE name='ledger_companies_sandbox_fixed'")
      .pluck()
      .get() as string;
    db.transaction(() => {
      db.exec("DROP TRIGGER ledger_companies_sandbox_fixed");
      const update = db.prepare("UPDATE ledger_companies SET sandbox=? WHERE company_id='F'");
      assert.equal(update.run(sandbox).changes, 1);
      db.exec(trigger);
    })();
  } finally {
    db.close();
  }
}

/** Runs `attempt` and proves it changed no byte, no row and no connection's change counter. */
async function rejectsWithoutWrites(
  target: string,
  attempt: () => Promise<unknown>,
  { expected = sandboxTarget as object, failSandboxRead = false } = {},
) {
  const bytes = readFileSync(target);
  tracking = trackSqliteConnections();
  const before = snapshotCompanyDb(target);
  const watch = watchTargetConnections(target, { failSandboxRead });
  await assert.rejects(attempt(), expected).finally(() => {
    assert.deepEqual(watch.stop(), { opened: 1, writable: 0 });
  });
  assert.deepEqual(writesBetween(before, snapshotCompanyDb(target)), {
    contentChanged: false,
    connectionsWithChanges: 0,
  });
  tracking.stop();
  tracking = undefined;
  assert.deepEqual(readFileSync(target), bytes);
}

test("an interrupted import whose company became a sandbox is refused on resume", async (t) => {
  const f = legacyFixture(t, { history: true }),
    target = join(f.directory, "interrupted.sqlite");
  await assert.rejects(
    run(f, target, {
      beforeBatchCommit(batch: number) {
        if (batch === 3) throw Error("interrupt");
      },
    }),
    /interrupt/,
  );
  forceSandbox(target, 1);
  await rejectsWithoutWrites(target, () => run(f, target));
  await rejectsWithoutWrites(target, () => run(f, target, {}, { withOpeningItems: false }));
  // A failing sandbox read is not "no sandbox": it may defer, but never reaches the writable reopen.
  await rejectsWithoutWrites(target, () => run(f, target), {
    expected: { message: injected },
    failSandboxRead: true,
  });
  forceSandbox(target, 0);
  // Positive control: the same watch sees the writable reopen of a resume that is allowed.
  const watch = watchTargetConnections(target);
  const resumed = await run(f, target).finally(() => {
    assert.ok(watch.stop().writable >= 1);
  });
  assert.equal(resumed.status, "imported");
});

test("a runtime ledger holding the plan's company as a sandbox is refused as SANDBOX_TARGET", async (t) => {
  const f = legacyFixture(t);
  const ledger = async (name: string, sandbox: boolean) => {
    const filename = join(f.directory, name);
    const storage = createSqliteStorage({ filename });
    try {
      await storage.migrate();
    } finally {
      await storage.close();
    }
    const store = createMasterDataStore({ filename });
    try {
      const service = new MasterDataService(store, () => "2026-01-01T00:00:00.000Z");
      await service.initialize(2026);
      await service.createCompany({
        code: "F",
        name: "Fictional",
        currency: "CNY",
        scale: 2,
        year: 2026,
        closeMode: "annual",
        sandbox,
      });
    } finally {
      await store.close();
    }
    return filename;
  };
  const sandbox = await ledger("sandbox.sqlite", true);
  await rejectsWithoutWrites(sandbox, () => run(f, sandbox));
  // AP/AR controls without --opening-items: the sandbox refusal comes before the required input.
  await rejectsWithoutWrites(sandbox, () => run(f, sandbox, {}, { withOpeningItems: false }));
  const real = await ledger("real.sqlite", false);
  const bytes = readFileSync(real);
  const required = await run(f, real, {}, { withOpeningItems: false }).catch(
    (error: unknown) => error,
  );
  assert.equal((required as { reason?: string }).reason, undefined);
  assert.equal((required as { code?: string }).code, "INVALID_INPUT");
  assert.match(String((required as Error).message), /opening-items is required/);
  const refused = await run(f, real).catch((error: unknown) => error);
  assert.equal((refused as { code?: string }).code, "CONFLICT");
  assert.equal((refused as { reason?: string }).reason, undefined);
  assert.deepEqual(readFileSync(real), bytes);
});
