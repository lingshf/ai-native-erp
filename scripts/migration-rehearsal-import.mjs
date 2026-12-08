// The measured `import` step of `bench-migration-rehearsal.mjs`: the same `executeLegacyImport`
// call as `storage-admin legacy-import`, with record-only phase timings and memory diagnostics.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { markTargetWork } from "./migration-rehearsal-marks.mjs";
import { memoryProbe } from "./migration-rehearsal-probe.mjs";

/** `["--drafts", "skip", ...]` CLI options to the `choices` object the import takes. */
function choicesFrom(options) {
  const choices = {};
  for (let index = 0; index < options.length; index += 2)
    choices[options[index].slice(2)] = options[index + 1];
  return choices;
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
  const at = {};
  const reconciling = () => Boolean(at.reconcileStart) && !at.finalCommitStart;
  const restoreMarks = markTargetWork(target, probe, reconciling);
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
          if (at.reconcileStart) mark("finalCommitStart")();
          else probe.sample();
        },
        beforeOpeningWrite: mark("writeStart"),
        beforeOpeningRecheck: mark("recheckStart"),
        beforeReconcile: (db) => {
          at.previousCommit = at.lastBatchCommit;
          const experiment = Number(process.env.ERP_REHEARSAL_ATTEMPT ?? 0) % 2 === 0;
          probe.phase(
            `pragmas temp=${db.pragma("temp.cache_size", { simple: true })} main=${db.pragma("main.cache_size", { simple: true })} store=${db.pragma("temp_store", { simple: true })} spill=${db.pragma("cache_spill", { simple: true })} experiment=${experiment}`,
          );
          if (experiment) db.pragma("temp.cache_size=-2048");
          mark("reconcileStart")();
        },
      },
    );
    mark("imported")();
    assert.equal(result.status, "imported");
  } finally {
    restoreMarks();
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
