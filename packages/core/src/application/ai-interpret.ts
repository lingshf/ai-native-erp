import { AiFailure, callAi, checkedAiTimeout, type AiPort } from "./ai-call.ts";
import {
  checkedInterpretRequest,
  type AiInterpretContext,
  type AiInterpretRequest,
} from "./ai-interpret-scopes/index.ts";
import { interpretInstruction } from "./ai-interpret-instructions.ts";

export * from "./ai-interpret-scopes/index.ts";
export { interpretInstruction };
export interface AiInterpretReads {
  context(input: AiInterpretRequest): Promise<AiInterpretContext>;
}
export const aiInterpretLimits = { bytes: 65536, answer: 1200 } as const;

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
    const fixed = interpretInstruction(input.teaching, input.scope.kind);
    const claims = scope.claims?.(context);
    const payload = {
      mode: "interpret" as const,
      prompt: input.question?.trim() ?? "",
      instruction: claims ? `${fixed} ${claims}` : fixed,
      context,
    };
    if (
      scope.rows(context) > scope.maxRows ||
      new TextEncoder().encode(JSON.stringify(payload)).length > aiInterpretLimits.bytes
    )
      return tooLarge;
    const refused = scope.refusal?.(context);
    if (refused) return { status: "invalid" as const, issues: refused };
    const text = (await callAi(this.port, this.timeoutMs, payload, signal)).trim();
    if (text.length > aiInterpretLimits.answer) throw new AiFailure("response");
    return { status: "answer" as const, text };
  }
}
