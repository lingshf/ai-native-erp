import { AiFailure, type AiPort } from "@erp/core/application";
import type { AiIntentContext } from "@erp/core/domain";
import {
  type DemoIntentScript,
  demoIntentScripts,
  demoIntentUnsupported,
  demoInterpretAnswer,
  demoLanguage,
  demoScripts,
  demoUnsupported,
} from "./demo-ai-scripts.ts";
import { demoBudgetDraftAnswer } from "./demo-ai-budget.ts";
import { demoMatchAnswer } from "./demo-ai-match.ts";

type CompletionInput = Parameters<AiPort["complete"]>[0];

/**
 * D849: `AI_PROVIDER=demo`. Scripted, deterministic and offline: it never creates an SDK client and
 * reads only the prompt, the mode and `context.period.month` (to date the candidate in that month).
 * In intent mode (D851) it also picks the party and product codes from the context it was given.
 * In interpret mode (D852) it returns fixed text chosen only by `context.language` and `teaching`,
 * except AI-06's trade scopes (D864), whose text is computed from the context (demo-ai-trade.ts).
 * In budget-draft mode (D861) it accepts one sentence and scales `previousNet` (demo-ai-budget.ts).
 * In match mode (D866) it settles the open items first due, first settled (demo-ai-match.ts).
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

export function demoAnswer(input: CompletionInput): string {
  if (input.mode === "intent") return demoIntentAnswer(input.prompt, input.context);
  if (input.mode === "interpret") return demoInterpretAnswer(input.context);
  if (input.mode === "budget-draft")
    return demoBudgetDraftAnswer(
      input.prompt,
      input.context,
      demoUnsupported(demoLanguage(input.prompt)),
    );
  if (input.mode === "match") return demoMatchAnswer(input.context);
  const { mode, prompt, context } = input;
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

/** Named in the prompt first, otherwise the lowest code; null when none has the side. */
function demoPick(items: AiIntentContext["parties"], side: "AP" | "AR", prompt: string) {
  const eligible = items
    .filter((item) => item.sides.includes(side))
    .sort((a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : 0));
  return (eligible.find((item) => prompt.includes(item.name)) ?? eligible[0])?.code ?? null;
}

/** FAMA-05 (D859): the codes of a script's required records; null when either is not eligible. */
function demoRequired(script: DemoIntentScript, context: AiIntentContext) {
  if (script.kind !== "invoice" || !script.requires) return undefined;
  const { side, requires } = script;
  const party = context.parties.find(
    (item) => item.name === requires.party && item.sides.includes(side),
  );
  const product = context.products.find(
    (item) => item.name === requires.product && item.type === "stock" && item.sides.includes(side),
  );
  return party && product ? { party: party.code, product: product.code } : null;
}

export function demoIntentAnswer(prompt: string, context: AiIntentContext): string {
  const language = demoLanguage(prompt);
  const script = demoIntentScripts.find(
    (item) => item.match.test(prompt) && demoRequired(item, context) !== null,
  );
  if (!script)
    return JSON.stringify({ kind: "unsupported", reason: demoIntentUnsupported(language) });
  if (script.kind === "journal") {
    const { journal } = script;
    return JSON.stringify({
      kind: "journal",
      memo: journal.memo[language],
      lines: [
        { account: journal.debit, side: "debit", amount: journal.amount },
        { account: journal.credit, side: "credit", amount: journal.amount },
      ],
      explanation: journal.rationale[language],
    });
  }
  const required = demoRequired(script, context);
  return JSON.stringify({
    kind: "invoice",
    side: script.side,
    party: required?.party ?? demoPick(context.parties, script.side, prompt),
    ...(script.currency && { currency: script.currency }),
    lines: [
      {
        product: required?.product ?? demoPick(context.products, script.side, prompt),
        quantity: script.quantity,
        unitPrice: script.unitPrice,
      },
    ],
    explanation: script.explanation[language],
  });
}
