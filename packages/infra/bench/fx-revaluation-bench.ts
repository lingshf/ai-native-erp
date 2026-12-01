// FX-10b (fx design §12, D794, D797): F4, an items-scope FX revaluation of the 100,000 seeded USD
// AR items through production HTTP, preview and confirm recorded without a budget. Every confirmed
// run is checked against D772 and cancelled untimed on its own date, so each next sample's U is 0.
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
  revaluationLoad,
} from "./fx-revaluation-fixture.ts";
import { type Server, measure } from "./tax.ts";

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
}

/** Untimed reset: cancels the run on its own date (C = D), leaving no U and no later guard. */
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
}

/** F4: preview and confirm of the items run on D₁…D₂₈, one closing day per sample, no budget. */
export async function measureRevaluation(
  server: Server,
  probe: LedgerProbe,
  seed: RevaluationSeed,
) {
  const unrealizedBefore = probe.unrealized();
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
    await cancelRun(server, runId, command.revaluationDate);
    assert.deepEqual(probe.unrealized(), unrealizedBefore, "U buckets back to pre-F4");
    return confirmed;
  };
  return [
    await measure(
      "F4-items-revaluation-preview-100k",
      PREVIEW_PATH,
      null,
      preview,
      "none: preview writes nothing",
    ),
    await measure(
      "F4-items-revaluation-confirm-100k",
      BASE,
      null,
      confirm,
      "each run D772-checked, then cancelled untimed on its own date (C = D) via HTTP; U back to pre-F4",
    ),
  ];
}
