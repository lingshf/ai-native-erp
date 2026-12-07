// The measured `import` step of `bench-migration-rehearsal.mjs`: the same `executeLegacyImport`
// call as `storage-admin legacy-import`, with record-only phase timings and memory diagnostics.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import Database from "better-sqlite3";
import { memoryProbe } from "./migration-rehearsal-probe.mjs";

/** `["--drafts", "skip", ...]` CLI options to the `choices` object the import takes. */
function choicesFrom(options) {
  const choices = {};
  for (let index = 0; index < options.length; index += 2)
    choices[options[index].slice(2)] = options[index + 1];
  return choices;
}

/** Phase marks around closing the target writer (its WAL checkpoint), without changing it. */
function markTargetClose(target, probe) {
  const close = Database.prototype.close;
  Database.prototype.close = function () {
    const writer = this.name === target && !this.readonly;
    if (writer) probe.phase("targetCloseStart");
    const result = close.call(this);
    if (writer) probe.phase("targetClosed");
    return result;
  };
  return () => {
    Database.prototype.close = close;
  };
}

/**
 * Opening-phase boundaries (M2-03b, D437 hooks), all record-only:
 * - openingValidationSeconds: the import's own validation of the opening-items file;
 * - openingWriteSeconds: writeOpening inside the final transaction;
 * - openingRecheckSeconds: the target-only opening re-check;
 * - finalCommitSeconds: reconciliation report, final commit and close;
 * - finalTransactionUntilReconcileSeconds: previous commit to reconcile (kept as a proxy).
 * `diagnostics.memory` (IMPORT-RSS-01) samples memory per batch and at each boundary.
 */
export async function importStep({ snapshot, target, openingItems }, options) {
  const { LegacyImportSnapshot } = await import("../packages/infra/src/legacy/import-plan.ts");
  const { executeLegacyImport } = await import("../packages/infra/src/storage/legacy-import.ts");
  const probe = memoryProbe();
  probe.phase("modulesLoaded");
  const manifest = JSON.parse(readFileSync(join(snapshot, "manifest.json"), "utf8"));
  const source = new LegacyImportSnapshot(snapshot, manifest);
  const restoreClose = markTargetClose(target, probe);
  const at = {};
  const mark = (name) => () => {
    at[name] = performance.now();
    probe.phase(name);
  };
  const seconds = (from, to) => (at[to] - at[from]) / 1000;
  try {
    const result = await executeLegacyImport(
      source,
      {
        target,
        choices: choicesFrom(options),
        openingItems: { bytes: readFileSync(openingItems) },
      },
      {
        beforeOpeningValidation: mark("validationStart"),
        afterOpeningValidation: mark("validationEnd"),
        beforeBatchCommit: () => {
          at.lastBatchCommit = performance.now();
          if (at.reconcileStart) probe.phase("finalCommitStart");
          else probe.sample();
        },
        beforeOpeningWrite: mark("writeStart"),
        beforeOpeningRecheck: mark("recheckStart"),
        beforeReconcile: () => {
          at.previousCommit = at.lastBatchCommit;
          mark("reconcileStart")();
        },
      },
    );
    mark("imported")();
    assert.equal(result.status, "imported");
  } finally {
    restoreClose();
    source.close();
  }
  return {
    recorded: {
      openingValidationSeconds: seconds("validationStart", "validationEnd"),
      openingWriteSeconds: seconds("writeStart", "recheckStart"),
      openingRecheckSeconds: seconds("recheckStart", "reconcileStart"),
      finalCommitSeconds: seconds("reconcileStart", "imported"),
      finalTransactionUntilReconcileSeconds: seconds("previousCommit", "reconcileStart"),
    },
    diagnostics: { memory: probe.stop() },
  };
}
