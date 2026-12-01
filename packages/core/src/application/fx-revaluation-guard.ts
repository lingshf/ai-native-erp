// FX-07 (fx design §7.3, §7.4): the batch rules of a revaluation run and of its cancel, and the
// guard that keeps settlements, actions and cash journals after the latest revaluation of their objects.
import { FxError } from "./fx-errors.ts";
import type {
  FxRevaluationItemScan,
  FxRevaluationRunView,
  FxRevaluationScope,
} from "./fx-revaluation-repository.ts";
import type { MasterDataRepository } from "./master-data.ts";

const LISTED_OBJECTS = 20;

/** Error params naming the first objects and how many there are. */
export const listedObjects = (objects: readonly string[]) => ({
  objects: objects.slice(0, LISTED_OBJECTS).join(","),
  count: String(objects.length),
});

const effectiveRuns = (runs: readonly FxRevaluationRunView[]) =>
  runs.filter((run) => run.cancels === null && run.cancelledBy === null);
const latestOf = (dates: readonly string[]) => [...dates].sort().at(-1) ?? "";
const lastCancelOf = (runs: readonly FxRevaluationRunView[]) =>
  latestOf(runs.flatMap((run) => (run.cancels ? [run.accountingDate] : [])));

/** §7.3: DUPLICATE on the same date, NOT_LATEST before the scope's last run or cancel. */
export async function assertRunnable(
  repo: MasterDataRepository,
  company: string,
  scope: FxRevaluationScope,
  date: string,
): Promise<void> {
  const runs = await repo.fxRevaluationScopeRuns(company, scope);
  const effective = effectiveRuns(runs);
  if (effective.some((run) => run.revaluationDate === date)) {
    throw new FxError("FX_REVALUATION_DUPLICATE", { revaluationDate: date });
  }
  const lastRun = latestOf(effective.map((run) => run.revaluationDate));
  if (date < lastRun || date < lastCancelOf(runs)) {
    throw new FxError("FX_REVALUATION_NOT_LATEST", { revaluationDate: date, ...listedObjects([]) });
  }
}

/**
 * §7.3, §7.4: NOT_LATEST when an object was settled or acted on after D, then
 * FX_ITEM_SOURCE_MISSING when a foreign item booked up to D has no H₀.
 */
export function assertObjectsCurrent(
  date: string,
  { later, missingSources }: Pick<FxRevaluationItemScan, "later" | "missingSources">,
): void {
  if (later.length) {
    throw new FxError("FX_REVALUATION_NOT_LATEST", {
      revaluationDate: date,
      ...listedObjects(later),
    });
  }
  if (missingSources.length) {
    throw new FxError("FX_ITEM_SOURCE_MISSING", {
      itemIds: missingSources.slice(0, LISTED_OBJECTS).join(","),
      count: String(missingSources.length),
    });
  }
}

/**
 * §7.3, §7.4: only the latest effective run of its scope, with no journal on its objects after its
 * boundary, can be cancelled, on or after its revaluation date and the scope's last cancel.
 */
export async function assertCancellable(
  repo: MasterDataRepository,
  company: string,
  run: FxRevaluationRunView,
  accountingDate: string,
): Promise<void> {
  const inUse = (objects: readonly string[] = []) =>
    new FxError("FX_REVALUATION_IN_USE", { runId: run.runId, ...listedObjects(objects) });
  if (run.cancels !== null || run.cancelledBy !== null) throw inUse();
  const runs = await repo.fxRevaluationScopeRuns(company, run.scope);
  if (latestOf(effectiveRuns(runs).map((other) => other.revaluationDate)) !== run.revaluationDate) {
    throw inUse();
  }
  if (accountingDate < latestOf([run.revaluationDate, lastCancelOf(runs)])) {
    throw new FxError("FX_REVALUATION_NOT_LATEST", {
      revaluationDate: accountingDate,
      ...listedObjects([]),
    });
  }
  const objects = await repo.fxRevaluationInUse(company, run);
  if (objects.length) throw inUse(objects);
}

/**
 * §7.3: a foreign settlement, action or cash journal dated on or before the latest effective
 * revaluation of one of its objects (same day included) needs that revaluation cancelled first; a
 * cancelled revaluation still blocks dates from D up to (not including) its cancellation date.
 */
export async function assertNotRevalued(
  repo: MasterDataRepository,
  company: string,
  date: string,
  itemIds: readonly string[],
  accounts: readonly string[] = [],
): Promise<void> {
  const revalued = await repo.fxRevaluedObjects(company, date, { itemIds, accounts });
  if (!revalued) return;
  throw new FxError("FX_SETTLEMENT_BEFORE_REVALUATION", {
    ...listedObjects(revalued.objects),
    date: revalued.date,
  });
}
