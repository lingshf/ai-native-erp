// GL-COST-01 (D1049–D1051): cost postings — a job costing run posted to the general ledger as one
// JOBCOST journal, and its red-letter reversal through the correction chain.
import type {
  CostingPostingConfirm,
  CostingPostingRequest,
  CostingReversalConfirm,
  CostingReversalRequest,
} from "@erp/core/contracts/costing-posting";
import { confirmPosting, previewPosting } from "./costing-posting-command.ts";
import type { CostingPlanContext } from "./costing-posting-plan.ts";
import type { CostingPostingScope, CostingPostingStore } from "./costing-posting-repository.ts";
import { confirmReversal, previewReversal } from "./costing-posting-reversal.ts";
import { costingRunDetail, costingRunsPage } from "./costing-posting-runs.ts";
import type { JournalService, JournalTools } from "./journals.ts";
import type { ExecutionLane } from "./use-cases.ts";

export class CostingPostingService {
  private readonly store: CostingPostingStore;
  private readonly journals: JournalService;
  private readonly tools: JournalTools;
  constructor(store: CostingPostingStore, journals: JournalService, tools: JournalTools) {
    this.store = store;
    this.journals = journals;
    this.tools = tools;
  }

  preview(company: string, request: CostingPostingRequest) {
    return this.store.read((repo) => previewPosting(this.context(repo), company, request));
  }
  /** One write transaction: committed facts first, so a retried command answers as before (§5). */
  confirm(company: string, request: CostingPostingConfirm) {
    return this.store.write((repo) => confirmPosting(this.context(repo), company, request));
  }
  runs(company: string, cursor?: string) {
    return this.store.read((repo) => costingRunsPage(repo, company, cursor));
  }
  run(company: string, runId: string) {
    return this.store.read((repo) => costingRunDetail(repo, company, runId));
  }
  previewReversal(company: string, runId: string, request: CostingReversalRequest) {
    return this.store.read((repo) => previewReversal(this.context(repo), company, runId, request));
  }
  confirmReversal(company: string, runId: string, request: CostingReversalConfirm) {
    return this.store.write((repo) => confirmReversal(this.context(repo), company, runId, request));
  }

  private context(repo: CostingPostingScope): CostingPlanContext {
    return { repo, journals: this.journals, tools: this.tools };
  }
}

export const costingPostingLanes = {
  preview: "heavy",
  confirm: "write",
  runs: "light",
  run: "light",
  previewReversal: "heavy",
  confirmReversal: "write",
} as const satisfies Record<string, ExecutionLane>;

export type CostingPostingApi = Pick<CostingPostingService, keyof typeof costingPostingLanes>;
