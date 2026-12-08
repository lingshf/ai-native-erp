import {
  DomainError,
  checkedCode,
  checkedTeachingMonth,
  parseAiCandidate,
  parseAiRationale,
  buildReports,
  journalError,
  type Company,
  type Period,
  type DimensionConfig,
  type ReportSnapshot,
  type Account,
  type AiIntentContext,
} from "@erp/core/domain";
import type { CostingPostingStore } from "./costing-posting-repository.ts";
import type { JournalService, JournalTools } from "./journals.ts";
import { AiFailure, callAi, checkedAiTimeout, type AiPort } from "./ai-call.ts";
import { readIntentContext, readIntentProductTaxCodes } from "./ai-intent-context.ts";
import { closeCounts } from "./period-close.ts";
import {
  readInterpretContext,
  type AiInterpretContext,
  type InterpretClock,
  type InterpretReaders,
  type AiInterpretRequest,
} from "./ai-interpret-scopes/index.ts";
import { readBudgetDraftContext, type AiBudgetDraftRequest } from "./ai-budget-draft.ts";
import {
  readSettlementMatchContext,
  type AiSettlementSuggestRequest,
} from "./ai-settlement-suggest.ts";

export { AiFailure, type AiFailureReason, type AiPort, type AiPortInput } from "./ai-call.ts";
export interface AiContext {
  readonly company: Pick<Company, "code" | "currency" | "scale" | "closeMode">;
  readonly period: Period;
  readonly snapshot: ReportSnapshot;
  readonly accounts: readonly Pick<
    Account,
    | "code"
    | "name"
    | "category"
    | "reportGroup"
    | "normalSide"
    | "purpose"
    | "manualAllowed"
    | "active"
    | "contraOf"
  >[];
  readonly dimensions: readonly DimensionConfig[];
  readonly report?: ReturnType<typeof buildReports>;
  readonly closing?: {
    readonly drafts: number;
    readonly queue: number;
    readonly priorPeriods: number;
  };
}
export interface AiRequest {
  readonly company: string;
  readonly month: string;
  readonly prompt: string;
}
export interface AiReads {
  context(mode: "draft" | "explain", input: AiRequest): Promise<AiContext>;
  preview: JournalService["preview"];
}
export function checkedAiRequest(input: AiRequest): void {
  checkedCode(input.company);
  checkedTeachingMonth(input.month);
  if (typeof input.prompt !== "string" || !input.prompt.trim() || input.prompt.length > 4000)
    throw new DomainError("INVALID_INPUT");
}
const systemClock: InterpretClock = { now: () => new Date().toISOString() };
export class AiContextService {
  private readonly store: CostingPostingStore;
  private readonly clock: InterpretClock;
  private readonly readers: InterpretReaders;
  /**
   * AI-17 (D1012): `clock` dates the interpretations that need the business day.
   * AI-23 (D1072): `readers` are the application reads a scope runs on the same read.
   */
  constructor(
    store: CostingPostingStore,
    clock: InterpretClock = systemClock,
    readers: InterpretReaders = {},
  ) {
    this.store = store;
    this.clock = clock;
    this.readers = readers;
  }
  draft(input: AiRequest): Promise<AiContext> {
    return this.context("draft", input);
  }
  explain(input: AiRequest): Promise<AiContext> {
    return this.context("explain", input);
  }
  intent(input: AiRequest): Promise<AiIntentContext> {
    checkedAiRequest(input);
    return this.store.read((repo) => readIntentContext(repo, input));
  }
  /** AI-07 (D865 AC3): the default tax codes of at most 20 products outside the context. */
  intentTaxCodes(company: string, month: string, products: readonly string[]) {
    checkedCode(company);
    checkedTeachingMonth(month);
    if (!Array.isArray(products) || products.length > 20) throw new DomainError("INVALID_INPUT");
    for (const product of products) checkedCode(product);
    return this.store.read((repo) => readIntentProductTaxCodes(repo, company, month, products));
  }
  /** AI-04 (D852): the registered scope's read-only context. */
  interpret(input: AiInterpretRequest): Promise<AiInterpretContext> {
    return this.store.read((repo) => readInterpretContext(repo, input, this.clock, this.readers));
  }
  /** FAMA-08 (D861): the budgetable accounts' previous-month nets and saved budgets. */
  budgetDraft(input: AiBudgetDraftRequest) {
    return this.store.read((repo) => readBudgetDraftContext(repo, input));
  }
  /** AI-08 (D866): the party's first 50 open items on one side and currency. */
  settlementMatch(input: AiSettlementSuggestRequest) {
    return this.store.read((repo) => readSettlementMatchContext(repo, input));
  }
  context(mode: "draft" | "explain", input: AiRequest): Promise<AiContext> {
    checkedAiRequest(input);
    return this.store.read(async (repo) => {
      const owner = await repo.company(input.company),
        period = await repo.period(input.company, input.month);
      if (!owner || !period) throw new DomainError("NOT_FOUND");
      if (mode === "draft" && period.status !== "open") journalError("date", "period");
      const rows =
        mode === "explain"
          ? await repo.reportBalances(input.company, input.month, "adjusted")
          : undefined;
      const accounts: Account[] = [];
      if (rows) accounts.push(...rows);
      else {
        let cursor: string | undefined;
        do {
          const page = await repo.accounts(input.company, {
            limit: 500,
            ...(cursor !== undefined ? { cursor } : {}),
          });
          accounts.push(...page.items);
          cursor = page.nextCursor ?? undefined;
        } while (cursor !== undefined);
      }
      return {
        company: {
          code: owner.code,
          currency: owner.currency,
          scale: owner.scale,
          closeMode: owner.closeMode,
        },
        period,
        snapshot: await repo.reportSnapshot(input.company),
        accounts: accounts
          .filter((row) => mode === "explain" || (row.active && row.manualAllowed))
          .map((row) => ({
            code: row.code,
            name: row.name,
            category: row.category,
            reportGroup: row.reportGroup,
            normalSide: row.normalSide,
            purpose: row.purpose,
            manualAllowed: row.manualAllowed,
            active: row.active,
            contraOf: row.contraOf,
          })),
        dimensions: await repo.dimensionCatalog(input.company),
        ...(rows
          ? {
              report: buildReports(owner, input.month, "adjusted", rows),
              closing: closeCounts(
                await repo.closeState(input.company, input.month, owner.closeMode === "annual"),
              ),
            }
          : {}),
      };
    });
  }
}
export class AiAssistantService {
  private readonly reads: AiReads;
  private readonly port: AiPort;
  private readonly tools: Pick<JournalTools, "id">;
  private readonly timeoutMs: number;
  constructor(reads: AiReads, port: AiPort, tools: Pick<JournalTools, "id">, timeoutMs = 30000) {
    this.reads = reads;
    this.port = port;
    this.tools = tools;
    this.timeoutMs = timeoutMs;
  }
  private async ask(mode: "draft" | "explain", input: AiRequest, signal?: AbortSignal) {
    checkedAiTimeout(this.timeoutMs);
    if (signal?.aborted) throw new AiFailure("cancelled");
    const context = await this.reads.context(mode, input);
    return callAi(this.port, this.timeoutMs, { mode, prompt: input.prompt, context }, signal);
  }
  async draft(input: AiRequest, signal?: AbortSignal) {
    const text = await this.ask("draft", input, signal);
    const candidate = parseAiCandidate(text, this.tools.id());
    const issue = (path: string, messageKey: string) => ({
      status: "invalid" as const,
      draft: candidate?.draft ?? null,
      rationale: candidate?.rationale ?? parseAiRationale(text),
      issues: [{ path, messageKey }],
    });
    if (!candidate) return issue("candidate", "api.error.ai.candidate");
    try {
      if (candidate.draft.date.slice(0, 7) !== input.month) journalError("date", "period");
      const pairs = new Set(
        [
          ...input.prompt.matchAll(
            /\b([A-Z][A-Z0-9_]{0,31})=([A-Z0-9][A-Z0-9_-]{0,39})(?![A-Z0-9_-])/gu,
          ),
        ].map((match) => `${match[1]}=${match[2]}`),
      );
      if (
        candidate.draft.lines.some((line) =>
          Object.entries(line.dimensions).some(([code, value]) => !pairs.has(`${code}=${value}`)),
        )
      )
        return issue("lines.dimensions", "api.error.ai.explicitDimensions");
      await this.reads.preview(input.company, candidate.draft);
    } catch (error) {
      if (!(error instanceof DomainError) || !["INVALID_INPUT", "CONFLICT"].includes(error.code))
        throw error;
      return issue(
        error.issue?.path ?? "candidate",
        error.issue
          ? `api.error.${"scope" in error.issue ? error.issue.scope : "account"}.${error.issue.rule}`
          : "api.error.ai.candidate",
      );
    }
    return { status: "candidate" as const, ...candidate };
  }
  async explain(input: AiRequest, signal?: AbortSignal) {
    return { text: await this.ask("explain", input, signal) };
  }
}
