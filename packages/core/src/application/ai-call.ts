import type { AiIntentContext } from "@erp/core/domain";
import type { AiContext } from "./ai-assistant.ts";
import type { AiInterpretContext } from "./ai-interpret-scopes/index.ts";
import type { BudgetDraftContext } from "./ai-budget-draft.ts";
import type { SettlementMatchContext } from "./ai-settlement-suggest.ts";

export type AiFailureReason =
  | "unavailable"
  | "timeout"
  | "cancelled"
  | "busy"
  | "response"
  | "cleanup";
export class AiFailure extends Error {
  readonly reason: AiFailureReason;
  constructor(reason: AiFailureReason) {
    super(`AI ${reason}`);
    this.name = "AiFailure";
    this.reason = reason;
  }
}
export type AiPortInput =
  | {
      readonly mode: "draft" | "explain";
      readonly prompt: string;
      readonly context: AiContext;
    }
  | { readonly mode: "intent"; readonly prompt: string; readonly context: AiIntentContext }
  | {
      readonly mode: "interpret";
      /** The follow-up question, possibly empty (AI-04, D852). */
      readonly prompt: string;
      /** Fixed text chosen by the teaching flag; never contains data. */
      readonly instruction: string;
      readonly context: AiInterpretContext;
    }
  | {
      readonly mode: "budget-draft";
      readonly prompt: string;
      readonly context: BudgetDraftContext;
    }
  | {
      readonly mode: "match";
      /** The optional note, possibly empty (AI-08, D866). */
      readonly prompt: string;
      readonly context: SettlementMatchContext;
    };
/** One adapter instance serves every mode; it owns the single in-flight call slot (D849, D851). */
export interface AiPort {
  complete(input: AiPortInput, signal: AbortSignal): Promise<string>;
}

export function checkedAiTimeout(timeoutMs: number): void {
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 300000)
    throw new AiFailure("unavailable");
}

/** Races the adapter against the timeout and the caller's abort; returns non-empty text. */
export async function callAi(
  port: AiPort,
  timeoutMs: number,
  input: AiPortInput,
  signal?: AbortSignal,
): Promise<string> {
  if (signal?.aborted) throw new AiFailure("cancelled");
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let interrupt: (reason: AiFailureReason) => void = () => {};
  const interrupted = new Promise<never>((_, reject) => {
    interrupt = (reason) => {
      reject(new AiFailure(reason));
      controller.abort();
    };
    timer = setTimeout(() => interrupt("timeout"), timeoutMs);
  });
  const cancelled = () => interrupt("cancelled");
  signal?.addEventListener("abort", cancelled, { once: true });
  try {
    if (signal?.aborted) cancelled();
    const text = await Promise.race([port.complete(input, controller.signal), interrupted]);
    if (controller.signal.aborted) throw new AiFailure("cancelled");
    if (typeof text !== "string" || !text.trim() || text.length > 262144)
      throw new AiFailure("response");
    return text;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancelled);
  }
}
