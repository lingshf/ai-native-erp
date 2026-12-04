// AI-11 (D881): the demo stocktake scripts. A submit, approve, cancel or reject prompt is answered
// `unsupported`; any other stocktake prompt counts the first stock product in the context.
import type { AiIntentContext } from "@erp/core/domain";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import type { DemoTradeIntentScript } from "./demo-ai-intent-trade.ts";

export interface DemoCountIntentScript {
  readonly match: RegExp;
  readonly kind: "count";
}

export const demoCountIntentScripts: readonly DemoTradeIntentScript[] = [
  {
    match:
      /(?:提交|审批|取消|驳回)盘点|\b(?:submit|approve|cancel|reject)\b.*\b(?:count|stocktake)/iu,
    kind: "redirect",
    reason: "countWorkflow",
  },
  { match: /盘点|stocktake|\bcount\b/iu, kind: "count" },
];

const explanation: Record<DemoLanguage, string> = {
  zh: "演示脚本：盘点生成一张盘点表候选：上下文中第一个库存商品，实盘数取语句中的第一个数字；盘点日为意图月份的最后一天。盘盈行的盈余成本请在盘点页填写，提交与审批也由你在盘点页完成。",
  en: "Demo script: a stocktake becomes a count sheet candidate: the first stock product in the context, counted at the first number in the prompt; the count date is the last day of the intent month. Enter any surplus cost, then submit and approve, on the counts page.",
};

export function demoCountAnswer(
  prompt: string,
  context: AiIntentContext,
  language: DemoLanguage,
): string {
  const product = context.products.find((item) => item.type === "stock")?.code ?? null;
  const countedQuantity = /\d+(?:\.\d+)?/u.exec(prompt)?.[0] ?? "0";
  return JSON.stringify({
    kind: "count",
    lines: [{ product, countedQuantity }],
    explanation: explanation[language],
  });
}
