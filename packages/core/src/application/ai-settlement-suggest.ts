// AI-08 (D866): `match` suggests which open items one payment or receipt settles. Two reads with
// the model call between them: the first fixes the 50 items and their revisions, the second is the
// existing settlement preview. Nothing is written: the page puts the items into its selection.
import {
  DomainError,
  checkSettlementMatch,
  checkedCode,
  formatMinor,
  parseSettlementMatch,
  settlementMinor,
  type SettlementMatchItem,
  type TradeSettlementCommand,
} from "@erp/core/domain";
import type { MasterDataRepository } from "./master-data.ts";
import type { JournalTools } from "./journals.ts";
import type { TradeSettlementPreview } from "./trade-documents.ts";
import { AiFailure, callAi, checkedAiTimeout, type AiPort } from "./ai-call.ts";

export interface AiSettlementSuggestRequest {
  readonly company: string;
  readonly side: "AP" | "AR";
  readonly party: string;
  readonly currency: string;
  readonly date: string;
  readonly amount: string;
  readonly prompt?: string | undefined;
  readonly language: "zh" | "en";
}
/** The §2.1 AI-08 row: what the model sees. No party name, other parties or invoice lines. */
export interface SettlementMatchContext {
  readonly company: string;
  readonly side: "AP" | "AR";
  readonly party: string;
  readonly currency: string;
  readonly date: string;
  readonly amount: string;
  readonly language: "zh" | "en";
  readonly openItems: readonly {
    readonly itemId: string;
    readonly externalNo: string;
    readonly documentDate: string;
    readonly dueDate: string;
    readonly discountDate: string;
    readonly remainingGross: string;
  }[];
}
export interface SettlementMatchScope {
  readonly context: SettlementMatchContext;
  readonly items: readonly SettlementMatchItem[];
  readonly scale: number;
}
export interface AiSettlementSuggestReads {
  context(input: AiSettlementSuggestRequest): Promise<SettlementMatchScope>;
  preview(command: TradeSettlementCommand): Promise<TradeSettlementPreview>;
}
export type AiSettlementSuggestIssue = {
  readonly path: (string | number)[];
  readonly code: string;
};
export const aiSettlementSuggestLimits = { prompt: 500, items: 50, bytes: 65536, issues: 20 };

export function checkedSettlementSuggestRequest(input: AiSettlementSuggestRequest): void {
  checkedCode(input.company);
  checkedCode(input.party);
  if (
    (input.side !== "AP" && input.side !== "AR") ||
    !/^[A-Z]{3}$/u.test(input.currency) ||
    !/^\d{4}-\d\d-\d\d$/u.test(input.date) ||
    typeof input.amount !== "string" ||
    (input.prompt !== undefined &&
      (typeof input.prompt !== "string" ||
        input.prompt.length > aiSettlementSuggestLimits.prompt)) ||
    (input.language !== "zh" && input.language !== "en")
  )
    throw new DomainError("INVALID_INPUT");
}

/** Read-only: filter by side, party, currency and open first, then due date and item order. */
export async function readSettlementMatchContext(
  repo: Pick<MasterDataRepository, "company" | "currencyScale" | "openItemPage">,
  input: AiSettlementSuggestRequest,
): Promise<SettlementMatchScope> {
  checkedSettlementSuggestRequest(input);
  if (!(await repo.company(input.company))) throw new DomainError("NOT_FOUND");
  const { prompt: _prompt, ...request } = input;
  const scale = await repo.currencyScale(input.currency);
  if (scale === null) return { context: { ...request, openItems: [] }, items: [], scale: 0 };
  const page = await repo.openItemPage(input.company, {
    side: input.side,
    party: input.party,
    currency: input.currency,
    status: "open",
    limit: aiSettlementSuggestLimits.items,
  });
  const openItems = page.items.map((item) => ({
    itemId: item.itemId,
    externalNo: item.externalNo,
    documentDate: item.documentDate,
    dueDate: item.dueDate,
    discountDate: item.discountDate,
    remainingGross: formatMinor(item.remainingGross, scale),
  }));
  return {
    context: { ...request, openItems },
    items: page.items.map(({ itemId, externalNo, dueDate, revision, remainingGross }) => ({
      itemId,
      externalNo,
      dueDate,
      revision,
      remainingGross,
    })),
    scale,
  };
}

/** A preview rejection keeps its own path and `api.error.<scope>.<rule>` code, as AI-02 does. */
async function previewed(work: () => Promise<TradeSettlementPreview>) {
  try {
    return { preview: await work() };
  } catch (error) {
    if (!(error instanceof DomainError) || !["INVALID_INPUT", "CONFLICT"].includes(error.code))
      throw error;
    if (!error.issue)
      return {
        issue: {
          path: [],
          code: error.code === "CONFLICT" ? "api.error.conflict" : "api.error.invalidRequest",
        },
      };
    const scope = "scope" in error.issue ? error.issue.scope : "account";
    const path = error.issue.path
      .split(".")
      .map((part) => (/^\d+$/u.test(part) ? Number(part) : part));
    return { issue: { path, code: `api.error.${scope}.${error.issue.rule}` } };
  }
}

const invalid = (issues: readonly AiSettlementSuggestIssue[]) => ({
  status: "invalid" as const,
  issues: issues.slice(0, aiSettlementSuggestLimits.issues),
});

export class AiSettlementSuggestService {
  private readonly reads: AiSettlementSuggestReads;
  private readonly port: AiPort;
  private readonly tools: Pick<JournalTools, "id">;
  private readonly timeoutMs: number;
  constructor(
    reads: AiSettlementSuggestReads,
    port: AiPort,
    tools: Pick<JournalTools, "id">,
    timeoutMs = 30000,
  ) {
    this.reads = reads;
    this.port = port;
    this.tools = tools;
    this.timeoutMs = timeoutMs;
  }
  async suggest(input: AiSettlementSuggestRequest, signal?: AbortSignal) {
    checkedAiTimeout(this.timeoutMs);
    checkedSettlementSuggestRequest(input);
    if (signal?.aborted) throw new AiFailure("cancelled");
    const { context, items, scale } = await this.reads.context(input);
    if (!items.length) return invalid([{ path: [], code: "no_open_items" }]);
    const amount = settlementMinor(input.amount, scale);
    if (amount === undefined || amount < 1) return invalid([{ path: ["amount"], code: "amount" }]);
    const payload = { mode: "match" as const, prompt: input.prompt?.trim() ?? "", context };
    if (new TextEncoder().encode(JSON.stringify(payload)).length > aiSettlementSuggestLimits.bytes)
      return invalid([{ path: [], code: "scope_too_large" }]);
    const reply = parseSettlementMatch(await callAi(this.port, this.timeoutMs, payload, signal));
    if (!reply) return invalid([{ path: [], code: "invalid" }]);
    const checked = checkSettlementMatch(reply, items, amount, scale);
    if (checked.issues.length) return invalid(checked.issues);
    const previewCommand: TradeSettlementCommand = {
      company: input.company,
      paymentId: this.tools.id(),
      side: input.side,
      party: input.party,
      currency: input.currency,
      accountingDate: input.date,
      documentDate: input.date,
      taxDate: input.date,
      items: checked.lines.map(({ itemId, revision, gross }) => ({
        itemId,
        revision,
        gross,
        takeDiscount: false,
      })),
    };
    const preview = await previewed(() => this.reads.preview(previewCommand));
    if (preview.issue) return invalid([preview.issue]);
    return {
      status: "candidate" as const,
      items: checked.lines.map(({ itemId, externalNo, dueDate, revision, gross }) => ({
        itemId,
        externalNo,
        dueDate,
        revision,
        gross,
      })),
      explanation: reply.explanation,
      preview: preview.preview,
      previewCommand,
      previewOnly: ["paymentId"] as ["paymentId"],
    };
  }
}
