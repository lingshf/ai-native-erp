import { AiFailure, type AiPort } from "@erp/core/application";
import { demoLanguage, demoScripts, demoUnsupported } from "./demo-ai-scripts.ts";

type CompletionInput = Parameters<AiPort["complete"]>[0];

/**
 * D849: `AI_PROVIDER=demo`. Scripted, deterministic and offline: it never creates an SDK client and
 * reads only the prompt, the mode and `context.period.month` (to date the candidate in that month).
 */
export class DemoAiAdapter implements AiPort {
  private busy = false;
  private readonly pause: (signal: AbortSignal) => Promise<void>;
  /** `pause` is a test seam that holds the single call slot open; production resolves at once. */
  constructor(options: { pause?: (signal: AbortSignal) => Promise<void> } = {}) {
    this.pause = options.pause ?? (async () => {});
  }
  async complete(input: CompletionInput, signal: AbortSignal): Promise<string> {
    if (signal.aborted) throw new AiFailure("cancelled");
    if (this.busy) throw new AiFailure("busy");
    this.busy = true;
    try {
      await this.pause(signal);
      if (signal.aborted) throw new AiFailure("cancelled");
      return demoAnswer(input);
    } finally {
      this.busy = false;
    }
  }
}

export function demoAnswer({ mode, prompt, context }: CompletionInput): string {
  const language = demoLanguage(prompt);
  const script = demoScripts.find((item) => item.match.test(prompt));
  if (!script) {
    const unsupported = demoUnsupported(language);
    return mode === "draft" ? JSON.stringify({ rationale: unsupported }) : unsupported;
  }
  if (mode === "explain") return script.explain[language];
  return JSON.stringify({
    date: `${context.period.month}-01`,
    memo: script.memo[language],
    kind: "normal",
    rationale: script.rationale[language],
    lines: [
      { account: script.debit, debit: script.amount, credit: "0" },
      { account: script.credit, debit: "0", credit: script.amount },
    ],
  });
}
