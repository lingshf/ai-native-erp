import {
  aiIntentLimits,
  intentInvoiceCommand,
  intentJournalDraft,
  parseAiIntent,
  type AiIntentContext,
} from "@erp/core/domain";
import type { JournalService, JournalTools } from "./journals.ts";
import type { TradeDocumentService } from "./trade-documents.ts";
import { AiFailure, callAi, checkedAiTimeout, type AiPort } from "./ai-call.ts";
import { checkedAiRequest, type AiRequest } from "./ai-assistant.ts";
import {
  type AiIntentTradeReads,
  invalidIntent as invalid,
  orderCandidate,
  previewed,
  quoteCandidate,
} from "./ai-intent-candidates.ts";
import { type AiIntentCountReads, countCandidate } from "./ai-intent-count.ts";
import { type AiIntentSettlementReads, settlementCandidate } from "./ai-intent-settlement.ts";

export interface AiIntentReads
  extends AiIntentTradeReads,
    AiIntentCountReads,
    AiIntentSettlementReads {
  context(input: AiRequest): Promise<AiIntentContext>;
  journalPreview: JournalService["preview"];
  invoicePreview: TradeDocumentService["preview"];
}
/**
 * AI-02 (D851): one prompt becomes a journal or an AP/AR invoice candidate; AI-07 (D865) adds AP/AR
 * order and AR quote candidates; AI-11 (D881) stocktake count sheets; AI-13 (D906) payments and
 * receipts as settlement candidates. The model writes only
 * the narrow shape; the domain completes the command and the existing read-only preview checks it.
 * Nothing is written: the user saves through the normal form.
 */
export class AiIntentService {
  private readonly reads: AiIntentReads;
  private readonly port: AiPort;
  private readonly tools: Pick<JournalTools, "id">;
  private readonly timeoutMs: number;
  constructor(
    reads: AiIntentReads,
    port: AiPort,
    tools: Pick<JournalTools, "id">,
    timeoutMs = 30000,
  ) {
    this.reads = reads;
    this.port = port;
    this.tools = tools;
    this.timeoutMs = timeoutMs;
  }
  async intent(input: AiRequest, signal?: AbortSignal) {
    checkedAiTimeout(this.timeoutMs);
    checkedAiRequest(input);
    if (signal?.aborted) throw new AiFailure("cancelled");
    const context = await this.reads.context(input);
    const payload = { mode: "intent" as const, prompt: input.prompt, context };
    if (
      context.accounts.length > aiIntentLimits.accounts ||
      context.dimensions.length > aiIntentLimits.dimensions ||
      new TextEncoder().encode(JSON.stringify(payload)).length > aiIntentLimits.bytes
    )
      return invalid(null, [{ path: [], code: "scope_too_large" }]);
    const parsed = parseAiIntent(await callAi(this.port, this.timeoutMs, payload, signal));
    if (!parsed.ok) return invalid(parsed.kind, parsed.issues);
    const output = parsed.output;
    if (output.kind === "unsupported")
      return { status: "unsupported" as const, reason: output.reason };
    if (output.kind === "order")
      return orderCandidate(output, this.tools.id(), context, this.reads);
    if (output.kind === "quote")
      return quoteCandidate(output, this.tools.id(), context, this.reads);
    if (output.kind === "count") return countCandidate(output, context, this.reads);
    if (output.kind === "settlement")
      return settlementCandidate(output, this.tools.id(), context, this.reads);
    if (output.kind === "journal") {
      const command = intentJournalDraft(output, this.tools.id(), input.month);
      const checked = await previewed("journal", () =>
        this.reads.journalPreview(input.company, command),
      );
      if ("failed" in checked) return checked.failed;
      const target = { page: "journals" as const };
      return {
        status: "candidate" as const,
        kind: "journal" as const,
        target,
        command,
        ...checked,
        explanation: output.explanation,
      };
    }
    if (output.currency !== undefined && !context.currencies.includes(output.currency))
      return invalid("invoice", [{ path: ["currency"], code: "invalid" }]);
    const command = intentInvoiceCommand(output, this.tools.id(), context);
    const checked = await previewed("invoice", () => this.reads.invoicePreview(command));
    if ("failed" in checked) return checked.failed;
    const target = { page: "tradeInvoices" as const, side: output.side };
    return {
      status: "candidate" as const,
      kind: "invoice" as const,
      target,
      command,
      ...checked,
      explanation: output.explanation,
    };
  }
}
