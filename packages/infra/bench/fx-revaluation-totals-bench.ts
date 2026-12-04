// FX-13b (D828): F4's second preview page (p95 ≤ 2 s, the page-1 request untimed) and the run
// history's first page after F4's 28 confirms and their cancels (p95 ≤ 1 s), each run carrying its
// object count and posted gain and loss; a cancel run's totals are its target's, negated.
import assert from "node:assert/strict";
import { fxRevaluationPreviewSchema, fxRevaluationRunPageSchema } from "@erp/core/contracts";
import { COMPANY } from "./fx-fixture.ts";
import {
  type RevaluationSeed,
  closingDays,
  expectedGainMinor,
  revaluationLoad,
} from "./fx-revaluation-fixture.ts";
import { type Server, measure } from "./tax.ts";
import { samples, warmups } from "./trade-http.ts";

const BASE = `/api/v1/companies/${COMPANY}/fx-revaluations`;
const PREVIEW_PATH = `${BASE}/preview`;
const RUNS_PATH = `${BASE}?limit=100`;
const PREVIEW_PAGE = 100;

/**
 * Page 1 untimed, then page 2 timed: the next 100 objects, ascending, after page 1's cursor. On
 * D₂₈, the latest run's date: an earlier day is refused once F4 has run (FX_REVALUATION_NOT_LATEST),
 * and every F4 run is cancelled by now, so D₂₈ is no duplicate.
 */
async function previewPage2(server: Server) {
  const command = { scope: "items", revaluationDate: closingDays.at(-1) as string };
  const first = await server.http(PREVIEW_PATH, fxRevaluationPreviewSchema, command);
  const { fingerprint, nextCursor: cursor } = first.value;
  assert.ok(cursor, "100,000 objects span more than one page");
  const second = await server.http(PREVIEW_PATH, fxRevaluationPreviewSchema, {
    ...command,
    cursor,
    fingerprint,
  });
  const ids = second.value.objects.map((object) => object.objectId);
  assert.equal(ids.length, PREVIEW_PAGE);
  assert.ok(ids[0] > cursor, "page 2 starts after page 1");
  assert.ok(
    ids.every((id, index) => index === 0 || ids[index - 1] < id),
    "ascending",
  );
  assert.equal(second.value.fingerprint, fingerprint);
  assert.deepEqual(second.value.summary, first.value.summary, "pages share one summary");
  return second;
}

/** Every confirm and its reset cancel, newest first, with each run's totals as posted. */
async function runsPage(server: Server, seed: RevaluationSeed) {
  const page = await server.http(RUNS_PATH, fxRevaluationRunPageSchema);
  const runs = page.value.items;
  assert.equal(runs.length, 2 * (warmups + samples), "F4's confirms and their cancels");
  const byId = new Map(runs.map((run) => [run.runId, run]));
  for (const run of runs) {
    assert.equal(run.objectCount, revaluationLoad.items, `${run.runId}: every item`);
    const target = run.cancels ? byId.get(run.cancels) : run;
    assert.ok(target, `${run.runId}: its target is on the page`);
    const gain = expectedGainMinor(seed, closingDays.indexOf(target.revaluationDate));
    const sign = run.cancels ? -1 : 1;
    assert.deepEqual(
      { gain: run.gainMinor, loss: run.lossMinor },
      { gain: sign * gain, loss: 0 },
      `${run.runId}: posted totals`,
    );
  }
  return page;
}

/** FX-13b's two F4 scenarios; run after `measureRevaluation`, whose runs the history reads. */
export async function measureRevaluationTotals(
  server: Server,
  seed: RevaluationSeed,
  previewBudgetMs: number,
  readBudgetMs: number,
) {
  const reset = "none: reads write nothing";
  return [
    await measure(
      "F4-items-revaluation-preview-page2-100k",
      PREVIEW_PATH,
      previewBudgetMs,
      () => previewPage2(server),
      reset,
    ),
    await measure(
      "F4-revaluation-runs-first-page-56",
      RUNS_PATH,
      readBudgetMs,
      () => runsPage(server, seed),
      reset,
    ),
  ];
}
