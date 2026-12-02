import { AiFailure, callAi, checkedAiTimeout, type AiPort } from "./ai-call.ts";
import {
  checkedInterpretRequest,
  type AiInterpretContext,
  type AiInterpretRequest,
} from "./ai-interpret-scopes/index.ts";

export * from "./ai-interpret-scopes/index.ts";
export interface AiInterpretReads {
  context(input: AiInterpretRequest): Promise<AiInterpretContext>;
}
export const aiInterpretLimits = { bytes: 65536, answer: 1200 } as const;

const baseInstruction = [
  "Interpret the company's financial statements for the month in `context`, in plain text only.",
  "Explain what makes up profit and the balance sheet and how it changed from the previous month.",
  "Amounts are integer minor units of `context.company.currency`; divide by 10^scale.",
  "When `context.previousMonth` is null there is no previous month: say so, do not guess.",
  "Use only the numbers in `context`. Answer `prompt` if it is not empty.",
  "Reply in `context.language` (zh = Simplified Chinese, en = English), at most 1,200 characters.",
  "Never return commands, JSON or code.",
].join(" ");
const teachingSection =
  "Teaching mode: end with a short section headed “会计原理” (zh) or “Accounting principles” (en) " +
  "that names the accounting principle behind the main movement.";

/** AI-04 (D836): the fixed instruction; the principles section is asked for only when teaching. */
export function interpretInstruction(teaching: boolean): string {
  return teaching ? `${baseInstruction} ${teachingSection}` : baseInstruction;
}

const tooLarge = {
  status: "invalid" as const,
  issues: [{ path: [] as string[], code: "scope_too_large" }],
};

/**
 * AI-04 (D836, D852): `interpret` reads one registered scope's context, sends it with the fixed
 * instruction and returns plain text. Read-only; an over-long answer fails rather than truncating.
 */
export class AiInterpretService {
  private readonly reads: AiInterpretReads;
  private readonly port: AiPort;
  private readonly timeoutMs: number;
  constructor(reads: AiInterpretReads, port: AiPort, timeoutMs = 30000) {
    this.reads = reads;
    this.port = port;
    this.timeoutMs = timeoutMs;
  }
  async interpret(input: AiInterpretRequest, signal?: AbortSignal) {
    checkedAiTimeout(this.timeoutMs);
    const scope = checkedInterpretRequest(input);
    if (signal?.aborted) throw new AiFailure("cancelled");
    const context = await this.reads.context(input);
    const payload = {
      mode: "interpret" as const,
      prompt: input.question?.trim() ?? "",
      instruction: interpretInstruction(input.teaching),
      context,
    };
    if (
      scope.rows(context) > scope.maxRows ||
      new TextEncoder().encode(JSON.stringify(payload)).length > aiInterpretLimits.bytes
    )
      return tooLarge;
    const text = (await callAi(this.port, this.timeoutMs, payload, signal)).trim();
    if (text.length > aiInterpretLimits.answer) throw new AiFailure("response");
    return { status: "answer" as const, text };
  }
}
