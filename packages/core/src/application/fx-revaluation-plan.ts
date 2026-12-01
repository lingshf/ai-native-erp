// FX-07 (fx design §7.2, §7.3; D796): the plan of a run or a cancel — what it writes, its preview
// summary and its fingerprint. Plans hold no ids in what the fingerprint covers, so a confirm
// that recomputes the same plan matches its preview.
import { type Company, DomainError, type JournalDraft } from "@erp/core/domain";
import { formatRate } from "./fx-rates.ts";
import { reversalDrafts, revaluationDrafts } from "./fx-revaluation-drafts.ts";
import { assertCancellable, assertObjectsCurrent, assertRunnable } from "./fx-revaluation-guard.ts";
import { closingRates, revaluationObjects, revaluedObjects } from "./fx-revaluation-objects.ts";
import type {
  FxRevaluationLineRow,
  FxRevaluationRunRow,
  FxRevaluationScope,
} from "./fx-revaluation-repository.ts";
import { readEffectiveFxSettings } from "./fx-settings.ts";
import type { JournalPreview, JournalService, JournalTools } from "./journals.ts";
import type { MasterDataRepository } from "./master-data.ts";
import type { FxUnrealizedRow } from "./trade-fx-settlement-repository.ts";

export interface FxRevaluationRequest {
  readonly company: string;
  readonly scope: FxRevaluationScope;
  readonly revaluationDate: string;
}
export interface FxRevaluationCancelRequest {
  readonly company: string;
  readonly runId: string;
  readonly accountingDate: string;
}

/** A planned run or cancel: what it writes, what it previews and its fingerprint. */
export interface RunPlan<S extends object = object> {
  readonly run: Omit<FxRevaluationRunRow, "boundarySequence" | "recordedAt">;
  readonly lines: readonly FxRevaluationLineRow[];
  readonly unrealized: readonly FxUnrealizedRow[];
  readonly journals: readonly JournalPreview[];
  readonly summary: S;
  readonly fingerprint: string;
}
export interface PlanContext {
  readonly repo: MasterDataRepository;
  readonly journals: JournalService;
  readonly tools: JournalTools;
}

export async function requiredCompany(repo: MasterDataRepository, code: string): Promise<Company> {
  const company = await repo.company(code);
  if (!company) throw new DomainError("NOT_FOUND");
  return company;
}
export async function requiredRun(repo: MasterDataRepository, company: string, runId: string) {
  const run = await repo.fxRevaluationRun(company, runId);
  if (!run) throw new DomainError("NOT_FOUND");
  return run;
}

/** Gain and loss as posted: the gain account is only credited and the loss account only debited. */
function postedTotals(journals: readonly JournalPreview[], gain: string, loss: string) {
  const lines = journals.flatMap((preview) => preview.plan.journals.flatMap((j) => j.lines));
  const total = (account: string, sign: number) =>
    lines.reduce(
      (sum, line) => (line.account === account ? sum + sign * (line.debit - line.credit) : sum),
      0,
    );
  return { gainMinor: total(gain, -1), lossMinor: total(loss, 1) };
}
const journalSizes = (journals: readonly JournalPreview[]) =>
  journals.map((preview) => ({
    lines: preview.plan.journals.reduce((n, journal) => n + journal.lines.length, 0),
  }));
const plannedJournals = (journals: readonly JournalPreview[]) =>
  journals.map((preview) => preview.plan.journals);

async function planJournals(ctx: PlanContext, company: string, drafts: readonly JournalDraft[]) {
  const fx = ctx.journals.adapter("FX");
  const planned: JournalPreview[] = [];
  for (const draft of drafts) planned.push(await fx.plan(ctx.repo, company, draft, []));
  return planned;
}
const draftHeader =
  (tools: JournalTools, runId: string, date: string, memo: string) => (index: number) => ({
    id: tools.id(),
    sourceRef: `FX:${runId}:${index + 1}`,
    date,
    memo,
  });

/** §7.2, D796: the fingerprint covers every line, the rate keys, the settings and the journal plans. */
export async function planRun(ctx: PlanContext, request: FxRevaluationRequest) {
  const { repo, tools } = ctx;
  const { scope, revaluationDate: date } = request;
  const company = await requiredCompany(repo, request.company);
  const settings = await readEffectiveFxSettings(repo, company.code, date);
  await assertRunnable(repo, company.code, scope, date);
  const { objects, ...guarded } = await revaluationObjects(repo, company.code, scope, date);
  assertObjectsCurrent(date, guarded);
  const currencies = objects.map((object) => object.currency);
  const rates = await closingRates(repo, company.code, currencies, date);
  const revalued = revaluedObjects(objects, rates, company, settings);
  const runId = tools.id();
  const header = draftHeader(tools, runId, date, `FX revaluation ${scope} ${date}`);
  const drafts = revaluationDrafts(revalued.deltas, settings, company.scale, header);
  const journals = await planJournals(ctx, company.code, drafts);
  const closing = [...rates.values()].map(({ currency, validFrom, version, rateE8, factor }) => ({
    ...{ currency, validFrom, version },
    rate: formatRate(BigInt(rateE8)),
    factor,
  }));
  const fingerprint = tools.hash([
    "fx-revaluation-v1",
    scope,
    date,
    settings.revision,
    closing,
    revalued.lines,
    revalued.unrealized,
    plannedJournals(journals),
  ]);
  const summary = {
    objectCount: revalued.lines.length,
    ...postedTotals(journals, settings.unrealizedGain, settings.unrealizedLoss),
    journals: journalSizes(journals),
    rates: closing,
    settingsRevision: settings.revision,
  };
  const run = {
    runId,
    scope,
    revaluationDate: date,
    accountingDate: date,
    cancels: null,
    settingsRevision: settings.revision,
  };
  const { lines, unrealized } = revalued;
  return { run, lines, unrealized, journals, summary, fingerprint };
}

/** §7.3: each journal reversed on C and each U entry negated; no settings are read. */
export async function planCancel(ctx: PlanContext, request: FxRevaluationCancelRequest) {
  const { repo, tools } = ctx;
  const { company, accountingDate } = request;
  await requiredCompany(repo, company);
  const target = await requiredRun(repo, company, request.runId);
  await assertCancellable(repo, company, target, accountingDate);
  const runId = tools.id();
  const header = draftHeader(tools, runId, accountingDate, `Cancel FX revaluation ${target.runId}`);
  const journals = await planJournals(ctx, company, reversalDrafts(target.journalIds, header));
  const unrealized = (await repo.fxRevaluationUnrealized(company, target.runId)).map((row) => ({
    ...row,
    amountAccMinor: -row.amountAccMinor,
  }));
  const { scope, revaluationDate, settingsRevision } = target;
  const run = {
    runId,
    scope,
    revaluationDate,
    accountingDate,
    cancels: target.runId,
    settingsRevision,
  };
  const fingerprint = tools.hash([
    "fx-revaluation-cancel-v1",
    target,
    accountingDate,
    unrealized,
    plannedJournals(journals),
  ]);
  const summary = {
    cancels: target.runId,
    unrealizedCount: unrealized.length,
    journals: journalSizes(journals),
  };
  return { run, lines: [], unrealized, journals, summary, fingerprint };
}
