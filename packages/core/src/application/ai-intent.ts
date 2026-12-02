import {
  DomainError,
  aiIntentLimits,
  intentInvoiceCommand,
  intentJournalDraft,
  parseAiIntent,
  type AiIntentContext,
  type AiIntentIssue,
} from "@erp/core/domain";
import type { JournalService, JournalTools } from "./journals.ts";
import type { TradeDocumentService } from "./trade-documents.ts";
import { AiFailure, callAi, checkedAiTimeout, type AiPort } from "./ai-call.ts";
import { checkedAiRequest, type AiRequest } from "./ai-assistant.ts";

export interface AiIntentReads {
  context(input: AiRequest): Promise<AiIntentContext>;
  journalPreview: JournalService["preview"];
  invoicePreview: TradeDocumentService["preview"];
}
const invalid = (kind: "journal" | "invoice" | null, issues: readonly AiIntentIssue[]) => ({
  status: "invalid" as const,
  kind,
  issues,
});

/** A preview rejection keeps its own path and `api.error.<scope>.<rule>` code (AI-02 AC2). */
function previewIssue(error: DomainError): AiIntentIssue {
  if (!error.issue)
    return {
      path: [],
      code: error.code === "CONFLICT" ? "api.error.conflict" : "api.error.invalidRequest",
    };
  const scope = "scope" in error.issue ? error.issue.scope : "account";
  return {
    path: error.issue.path.split(".").map((part) => (/^\d+$/u.test(part) ? Number(part) : part)),
    code: `api.error.${scope}.${error.issue.rule}`,
  };
}
async function previewed<T>(kind: "journal" | "invoice", work: () => Promise<T>) {
  try {
    return { preview: await work() };
  } catch (error) {
    if (!(error instanceof DomainError) || !["INVALID_INPUT", "CONFLICT"].includes(error.code))
      throw error;
    return { failed: invalid(kind, [previewIssue(error)]) };
  }
}

/**
 * AI-02 (D851): one prompt becomes a journal or an AP/AR invoice candidate. The model writes only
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
