// AI-13 (D906): the demo payment and receipt scripts. Saving, posting or reversing a settlement is
// answered `unsupported`; a receipt settles the first AR party's open items, a payment the first
// AP party's, for the first number in the prompt and any `INV-…` numbers it names.
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import type { DemoTradeIntentScript } from "./demo-ai-intent-trade.ts";

export interface DemoSettlementIntentScript {
  readonly match: RegExp;
  readonly kind: "settlement";
  readonly side: "AP" | "AR";
}

export const demoSettlementIntentScripts: readonly DemoTradeIntentScript[] = [
  {
    match:
      /(?:保存|过账|冲销|撤销|取消|反)核销|(?:保存|过账|冲销|撤销|取消).*(?:付款|收款|收到|核销)|\b(?:save|post|reverse|cancel|undo)\b.*\bsettlement|\b(?:save|post|reverse|cancel|undo)\b.*\b(?:pay(?:ment)?|paid|receipt|receiv(?:e|ed))\b/iu,
    kind: "redirect",
    reason: "settlementWorkflow",
  },
  { match: /收款|收到.*款|\breceiv(?:e|ed)\b|\breceipt\b/iu, kind: "settlement", side: "AR" },
  { match: /付款|\bpay(?:ment)?\b|\bpaid\b/iu, kind: "settlement", side: "AP" },
];

const explanation: Record<DemoLanguage, string> = {
  zh: "演示脚本：收款或付款生成一张核销候选：该侧第一个往来单位，金额取语句中的第一个数字，按到期日先后（或按语句中的 INV- 单号顺序）全额核销，最后一张可部分核销，不取折扣。保存请在核销页完成。",
  en: "Demo script: a receipt or payment becomes a settlement candidate: the side's first party, for the first number in the prompt, settling open items in due-date order (or in the order of the INV- numbers named) in full, the last one possibly in part, without discount. Save it on the settlement page.",
};

const refPattern = /INV-\S+/gu;

/**
 * The first number outside the document numbers, with its thousands separators removed and its
 * sign kept (a minus or "−" before it), so a negative amount is rejected rather than settled.
 */
function demoAmount(prompt: string): string {
  const text = prompt.replace(refPattern, " ");
  const found = /[-−]?\d[\d,]*(?:\.\d+)?/u.exec(text)?.[0] ?? "0";
  return found.replace("−", "-").replaceAll(",", "");
}

/** `party` is the caller's pick for the script's side (`demoPick`), null when none has it. */
export function demoSettlementAnswer(
  script: DemoSettlementIntentScript,
  prompt: string,
  party: string | null,
  language: DemoLanguage,
): string {
  const refs = prompt.match(refPattern) ?? [];
  return JSON.stringify({
    kind: "settlement",
    side: script.side,
    party,
    amount: demoAmount(prompt),
    ...(refs.length && { refs }),
    explanation: explanation[language],
  });
}
