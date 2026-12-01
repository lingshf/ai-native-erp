// FX-11 (fx design §12, D797, D810, D816): F4, an items-scope FX revaluation of the 100,000 seeded
// USD AR items through production HTTP. Preview p95 ≤ 2 s; confirm p95 ≤ 4 s (D820), and the last
// measured confirm (run 28) takes ≤ 1.5 × the first (run 5), so a confirm is bounded by the run,
// not by the run history (D816, FX-12). Every confirmed run is checked against D772 and cancelled
// outside the confirm's timing on its own date, so each next sample's U is 0; that cancel's
// preview and confirm are recorded without a budget (FX-11 acceptance 8).
import assert from "node:assert/strict";
import {
  fxRevaluationCancelPreviewSchema,
  fxRevaluationCancelReceiptSchema,
  fxRevaluationPreviewSchema,
  fxRevaluationReceiptSchema,
} from "@erp/core/contracts";
import { COMPANY, SETTINGS_ACCOUNTS } from "./fx-fixture.ts";
import type { LedgerProbe } from "./fx-probe.ts";
import {
  AR_CONTROL_ACCOUNT,
  type RevaluationSeed,
  closingDays,
  expectedGainMinor,
  revaluationKeyDimensions,
  revaluationLoad,
} from "./fx-revaluation-fixture.ts";
import { type Sample, type Scenario, type Server, measure } from "./tax.ts";

const BASE = `/api/v1/companies/${COMPANY}/fx-revaluations`;
const PREVIEW_PATH = `${BASE}/preview`;
/** D772: a journal holds at most 500 lines; a unit is one key's control and P&L line. */
const MAX_JOURNAL_LINES = 500;
const [GAIN_ACCOUNT] = SETTINGS_ACCOUNTS.unrealizedGain;
const [LOSS_ACCOUNT] = SETTINGS_ACCOUNTS.unrealizedLoss;
const EXPECTED_JOURNALS = Math.ceil(revaluationLoad.keys / revaluationLoad.unitsPerJournal);

type Summary = {
  objectCount: number;
  gainMinor: number;
  lossMinor: number;
  journals: { lines: number }[];
};

/** The run as planned: every item, only gains, ⌈K/250⌉ journals of ≤ 500 lines. */
function assertSummary(summary: Summary, seed: RevaluationSeed, dayIndex: number) {
  assert.equal(summary.objectCount, revaluationLoad.items, "every seeded item is an object");
  assert.equal(summary.gainMinor, expectedGainMinor(seed, dayIndex), "gain = Σ(closing − H₀)");
  assert.equal(summary.lossMinor, 0, "closing rates exceed every booking rate");
  assert.equal(summary.journals.length, EXPECTED_JOURNALS);
  for (const { lines } of summary.journals) assert.ok(lines <= MAX_JOURNAL_LINES, "≤ 500 lines");
}

async function previewRun(server: Server, seed: RevaluationSeed, dayIndex: number) {
  const command = { scope: "items", revaluationDate: closingDays[dayIndex] as string };
  const preview = await server.http(PREVIEW_PATH, fxRevaluationPreviewSchema, command);
  assert.equal(preview.value.empty, false);
  assert.equal(preview.value.objectCount, revaluationLoad.items);
  assertSummary(preview.value.summary, seed, dayIndex);
  return { command, preview };
}

/** D772 on the posted journals: balanced, ≤ 500 lines, each key once, control = U = gain. */
function assertPosted(
  probe: LedgerProbe,
  runId: string,
  journalIds: readonly string[],
  gain: number,
) {
  assert.equal(journalIds.length, EXPECTED_JOURNALS, "⌈K/250⌉ journals");
  const facts = probe.revaluationRun(runId, journalIds, AR_CONTROL_ACCOUNT);
  assert.equal(facts.journals.length, EXPECTED_JOURNALS);
  for (const journal of facts.journals) {
    assert.ok(journal.lines <= MAX_JOURNAL_LINES, `${journal.entryId}: ≤ 500 lines`);
    assert.equal(journal.debit, journal.credit, `${journal.entryId}: balanced`);
  }
  assert.equal(facts.controlLines, revaluationLoad.keys, "one control line per key");
  assert.equal(facts.controlKeys, revaluationLoad.keys, "every key exactly once");
  assert.deepEqual(
    {
      control: facts.controlNet,
      unrealized: facts.unrealizedNet,
      gain: facts.creditNet(GAIN_ACCOUNT),
    },
    { control: gain, unrealized: gain, gain },
    "control Σ = U Σ = gain Σ",
  );
  assert.equal(facts.lineCount(LOSS_ACCOUNT), 0, "no loss lines");
  assertUnits(facts.units(GAIN_ACCOUNT));
}

/** D772 per key: each seeded key is one unit in one journal, its control line and its matching
 * gain line, with equal opposite amounts. */
function assertUnits(units: ReturnType<ReturnType<LedgerProbe["revaluationRun"]>["units"]>) {
  assert.deepEqual(
    units.map((unit) => unit.dimensions),
    revaluationKeyDimensions,
    "each seeded key in exactly one journal",
  );
  for (const unit of units) {
    const where = `${unit.entryId} ${unit.dimensions}`;
    assert.deepEqual(
      { lines: unit.lines, control: unit.controlLines, gain: unit.plLines },
      { lines: 2, control: 1, gain: 1 },
      `${where}: one control and its gain line`,
    );
    assert.ok(unit.controlNet > 0, `${where}: a gain`);
    assert.equal(unit.plNet, unit.controlNet, `${where}: gain = control`);
  }
}

/** Reset outside the confirm's timing: cancels the run on its own date (C = D), leaving no U. */
async function cancelRun(server: Server, runId: string, accountingDate: string) {
  const path = `${BASE}/${runId}/cancel`;
  const preview = await server.http(`${path}/preview`, fxRevaluationCancelPreviewSchema, {
    accountingDate,
  });
  assert.equal(preview.value.summary.unrealizedCount, revaluationLoad.items);
  const receipt = await server.http(path, fxRevaluationCancelReceiptSchema, {
    accountingDate,
    fingerprint: preview.value.fingerprint,
  });
  assert.equal(receipt.value.journalIds.length, EXPECTED_JOURNALS);
  return { preview, receipt };
}

/** Replays the reset cancels' samples, in confirm order, as their own scenarios. */
async function measureCancels(previews: Sample[], receipts: Sample[]) {
  const replay = (recorded: Sample[]) => async () => {
    const sample = recorded.shift();
    assert.ok(sample, "one cancel per confirm sample");
    return sample;
  };
  const reset = "recorded from each F4 confirm's reset cancel (C = D); writes nothing more";
  const path = `${BASE}/{runId}/cancel`;
  return [
    await measure(
      "F4-items-revaluation-cancel-preview-100k",
      `${path}/preview`,
      null,
      replay(previews),
      reset,
    ),
    await measure("F4-items-revaluation-cancel-100k", path, null, replay(receipts), reset),
  ];
}

/** D820: the confirm's p95 budget, given the re-plan and posting floor outside FX-12's scope. */
const CONFIRM_BUDGET_MS = 4_000;
/** FX-12 acceptance 2: the last measured confirm over the first, at most. */
const MAX_CONFIRM_GROWTH = 1.5;

/** The confirm scenario with its growth (last over first measured sample) added to its gate. */
function bounded(confirm: Scenario) {
  const growth = confirm.rawMs[confirm.rawMs.length - 1] / confirm.rawMs[0];
  console.info(JSON.stringify({ name: confirm.name, growth, maxGrowth: MAX_CONFIRM_GROWTH }));
  return {
    ...confirm,
    growth,
    maxGrowth: MAX_CONFIRM_GROWTH,
    pass: confirm.pass && growth <= MAX_CONFIRM_GROWTH,
  };
}

/**
 * F4: preview (p95 ≤ `previewBudgetMs`) and confirm (p95 ≤ 4 s and bounded, FX-12) of the
 * items run on D₁…D₂₈, one closing day per sample, then the reset cancels' preview and confirm
 * (no budget).
 */
export async function measureRevaluation(
  server: Server,
  probe: LedgerProbe,
  seed: RevaluationSeed,
  previewBudgetMs: number,
) {
  const unrealizedBefore = probe.unrealized();
  const cancelPreviews: Sample[] = [];
  const cancelReceipts: Sample[] = [];
  let previewDay = 0;
  let confirmDay = 0;
  const preview = async () => (await previewRun(server, seed, previewDay++)).preview;
  const confirm = async () => {
    const dayIndex = confirmDay++;
    const { command, preview: planned } = await previewRun(server, seed, dayIndex);
    const fingerprint = planned.value.fingerprint;
    const confirmed = await server.http(BASE, fxRevaluationReceiptSchema, {
      ...command,
      fingerprint,
    });
    const { runId, journalIds, summary } = confirmed.value;
    assert.ok(runId, "a run was posted");
    assertSummary(summary, seed, dayIndex);
    assertPosted(probe, runId, journalIds, summary.gainMinor);
    const cancelled = await cancelRun(server, runId, command.revaluationDate);
    cancelPreviews.push(cancelled.preview);
    cancelReceipts.push(cancelled.receipt);
    assert.deepEqual(probe.unrealized(), unrealizedBefore, "U buckets back to pre-F4");
    return confirmed;
  };
  return [
    await measure(
      "F4-items-revaluation-preview-100k",
      PREVIEW_PATH,
      previewBudgetMs,
      preview,
      "none: preview writes nothing",
    ),
    bounded(
      await measure(
        "F4-items-revaluation-confirm-100k",
        BASE,
        CONFIRM_BUDGET_MS,
        confirm,
        "each run D772-checked, then cancelled outside this timing on its own date (C = D) via HTTP; U back to pre-F4",
      ),
    ),
    ...(await measureCancels(cancelPreviews, cancelReceipts)),
  ];
}
