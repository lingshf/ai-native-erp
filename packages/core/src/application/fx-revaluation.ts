// FX-07 (fx design §7; D793, D796): revaluation preview, confirm, cancel and history. The three
// scopes share this flow; they differ only in fx-revaluation-objects.ts.
import { checkedCode } from "@erp/core/domain";
import { FxError, ensure, isDay } from "./fx-errors.ts";
import {
  type FxRevaluationCancelRequest,
  type FxRevaluationRequest,
  type PlanContext,
  type RunPlan,
  planCancel,
  planRun,
  requiredCompany,
  requiredRun,
} from "./fx-revaluation-plan.ts";
import type { FxRevaluationLineRow, FxRevaluationScope } from "./fx-revaluation-repository.ts";
import type { JournalService, JournalTools } from "./journals.ts";
import type { MasterDataRepository, MasterDataStore } from "./master-data.ts";
import type { ExecutionLane } from "./use-cases.ts";

export type { FxRevaluationCancelRequest, FxRevaluationRequest } from "./fx-revaluation-plan.ts";

const SCOPES: readonly string[] = ["items", "cash", "gl"] satisfies FxRevaluationScope[];
const PREVIEW_OBJECTS = 100;
const RUNS_LIMIT = 100;
const LINES_LIMIT = 500;
const RUN_ID = /^[0-9A-Za-z_-]{1,64}$/u;
const OBJECT_ID = /^[!-~]{1,100}$/u;
const FINGERPRINT = /^[0-9a-f]{64}$/u;

export type FxRevaluationConfirm<R> = R & { readonly fingerprint: string };
export type FxRevaluationPreviewRequest = FxRevaluationRequest & {
  readonly cursor?: string;
  readonly fingerprint?: string;
};
export interface FxRevaluationPageRequest {
  readonly limit?: number;
  readonly cursor?: string;
}

function checkedRequest(request: FxRevaluationRequest): void {
  checkedCode(request.company);
  ensure(SCOPES.includes(request.scope), "scope");
  ensure(isDay(request.revaluationDate), "revaluationDate");
}
function checkedCancel(request: FxRevaluationCancelRequest): void {
  checkedCode(request.company);
  ensure(typeof request.runId === "string" && RUN_ID.test(request.runId), "run");
  ensure(isDay(request.accountingDate), "accountingDate");
}
const checkedFingerprint = (fingerprint: unknown) =>
  ensure(typeof fingerprint === "string" && FINGERPRINT.test(fingerprint), "fingerprint");
function checkedPage(query: FxRevaluationPageRequest, max: number, cursor: RegExp) {
  const limit = query.limit ?? max;
  ensure(Number.isInteger(limit) && limit >= 1 && limit <= max, "limit");
  ensure(query.cursor === undefined || cursor.test(query.cursor), "cursor");
  return { limit, ...(query.cursor === undefined ? {} : { cursor: query.cursor }) };
}
function checkedPreviewPage({ cursor, fingerprint }: FxRevaluationPreviewRequest): void {
  ensure(cursor === undefined || OBJECT_ID.test(cursor), "cursor");
  if (cursor !== undefined || fingerprint !== undefined) checkedFingerprint(fingerprint);
}
/** FX-13b (D828): plan lines ascend by object id, as run lines are paged (fx-revaluation-runs.ts). */
function previewPage(lines: readonly FxRevaluationLineRow[], cursor: string | undefined) {
  const start = cursor === undefined ? 0 : lines.findIndex((line) => line.objectId > cursor);
  const rest = start < 0 ? [] : lines.slice(start);
  const objects = rest.slice(0, PREVIEW_OBJECTS);
  const nextCursor = rest.length > PREVIEW_OBJECTS ? objects[objects.length - 1].objectId : null;
  return { objects, nextCursor };
}
/** A confirm writes only the plan its preview showed (D796). */
function matching<P extends RunPlan>(plan: P, fingerprint: string): P {
  if (plan.fingerprint !== fingerprint) throw new FxError("FX_RATE_STALE");
  return plan;
}

export class FxRevaluationService {
  private readonly store: MasterDataStore;
  private readonly journals: JournalService;
  private readonly tools: JournalTools;
  constructor(store: MasterDataStore, journals: JournalService, tools: JournalTools) {
    this.store = store;
    this.journals = journals;
    this.tools = tools;
  }

  /** A later page (with `cursor`) recomputes the plan and fails FX_RATE_STALE once it changed. */
  preview(request: FxRevaluationPreviewRequest) {
    checkedRequest(request);
    checkedPreviewPage(request);
    return this.store.read(async (repo) => {
      const plan = await planRun(this.context(repo), request);
      if (request.fingerprint !== undefined) matching(plan, request.fingerprint);
      const { lines, summary, fingerprint } = plan;
      const page = previewPage(lines, request.cursor);
      return { empty: !lines.length, summary, ...page, objectCount: lines.length, fingerprint };
    });
  }
  confirm(request: FxRevaluationConfirm<FxRevaluationRequest>) {
    checkedRequest(request);
    checkedFingerprint(request.fingerprint);
    return this.store.write(async (repo) => {
      const plan = matching(await planRun(this.context(repo), request), request.fingerprint);
      if (plan.lines.length) return this.record(repo, request.company, plan);
      return { runId: null, boundarySequence: null, journalIds: [], summary: plan.summary };
    });
  }
  previewCancel(request: FxRevaluationCancelRequest) {
    checkedCancel(request);
    return this.store.read(async (repo) => {
      const { summary, fingerprint } = await planCancel(this.context(repo), request);
      return { summary, fingerprint };
    });
  }
  confirmCancel(request: FxRevaluationConfirm<FxRevaluationCancelRequest>) {
    checkedCancel(request);
    checkedFingerprint(request.fingerprint);
    return this.store.write(async (repo) => {
      const plan = matching(await planCancel(this.context(repo), request), request.fingerprint);
      return this.record(repo, request.company, plan);
    });
  }
  /** Runs newest first, cancel runs included, each with the run that cancelled it. */
  runs(company: string, query: FxRevaluationPageRequest & { readonly scope?: string } = {}) {
    checkedCode(company);
    ensure(query.scope === undefined || SCOPES.includes(query.scope), "scope");
    const page = checkedPage(query, RUNS_LIMIT, RUN_ID);
    const scope = (query.scope ?? null) as FxRevaluationScope | null;
    return this.read(company, (repo) => repo.fxRevaluationRunsPage(company, scope, page));
  }
  lines(company: string, runId: string, query: FxRevaluationPageRequest = {}) {
    checkedCode(company);
    ensure(RUN_ID.test(runId), "run");
    const page = checkedPage(query, LINES_LIMIT, OBJECT_ID);
    return this.read(company, async (repo) => {
      await requiredRun(repo, company, runId);
      return repo.fxRevaluationLinesPage(company, runId, page);
    });
  }

  private context(repo: MasterDataRepository): PlanContext {
    return { repo, journals: this.journals, tools: this.tools };
  }
  private read<T>(company: string, view: (repo: MasterDataRepository) => Promise<T>): Promise<T> {
    return this.store.read(async (repo) => {
      await requiredCompany(repo, company);
      return view(repo);
    });
  }

  /** One transaction: journals, then the boundary after them (D793), then the run rows. */
  private async record<S extends object>(
    repo: MasterDataRepository,
    company: string,
    plan: RunPlan<S>,
  ) {
    const journalIds: string[] = [];
    for (const journal of plan.journals) {
      journalIds.push(...(await this.journals.commit(repo, journal, this.tools.id())).journalIds);
    }
    const boundarySequence = await repo.journalSequenceMax(company);
    const run = { ...plan.run, boundarySequence, recordedAt: this.tools.now() };
    const { lines, unrealized } = plan;
    await repo.insertFxRevaluation(company, { run, lines, unrealized, journalIds });
    return { runId: run.runId, boundarySequence, journalIds, summary: plan.summary };
  }
}

export const fxRevaluationLanes = {
  preview: "heavy",
  previewCancel: "heavy",
  runs: "light",
  lines: "light",
  confirm: "write",
  confirmCancel: "write",
} as const satisfies Record<string, ExecutionLane>;

export type FxRevaluationApi = Pick<FxRevaluationService, keyof typeof fxRevaluationLanes>;
