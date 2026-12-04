// AI-07 (D865): the demo scripts for orders, quotes and the prompts redirected elsewhere. They lead
// the intent scripts, so "采购订单" is an order, not an invoice; AI-13 (D906) payments and receipts
// lead them all, so a payment is never an order.
import type { AiIntentContext } from "@erp/core/domain";
import { aiIntentRedirects } from "@erp/core/contracts/ai-intent";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import {
  type DemoCountIntentScript,
  demoCountAnswer,
  demoCountIntentScripts,
} from "./demo-ai-intent-count.ts";
import {
  type DemoSettlementIntentScript,
  demoSettlementAnswer,
  demoSettlementIntentScripts,
} from "./demo-ai-intent-settlement.ts";

export type DemoTradeIntentScript =
  | {
      readonly match: RegExp;
      readonly kind: "order" | "quote";
      readonly side: "AP" | "AR";
      readonly quantity: string;
      readonly unitPrice: string;
      readonly explanation: Record<DemoLanguage, string>;
    }
  | {
      readonly match: RegExp;
      readonly kind: "redirect";
      readonly reason: "settlementWorkflow" | "countWorkflow";
    }
  | DemoCountIntentScript
  | DemoSettlementIntentScript;

export const demoTradeIntentScripts: readonly DemoTradeIntentScript[] = [
  // AI-13 (D906): replaces AI-07's payment and receipt redirect; one that names an order is not one.
  ...demoSettlementIntentScripts,
  // AI-11 (D881): a stocktake that names an order is a count, or its submission a redirect.
  ...demoCountIntentScripts,
  {
    match: /采购订单|purchase order/iu,
    kind: "order",
    side: "AP",
    quantity: "10",
    unitPrice: "20",
    explanation: {
      zh: "演示脚本：向供应商下采购订单，生成一张采购（AP）订单候选：10 件，单价 20，税码取该商品的默认税码；订单号留空由你填写。",
      en: "Demo script: a purchase order becomes an AP order candidate: 10 units at 20, using the product's default tax code; you fill in the order number.",
    },
  },
  {
    match: /销售订单|sales order/iu,
    kind: "order",
    side: "AR",
    quantity: "5",
    unitPrice: "30",
    explanation: {
      zh: "演示脚本：客户下销售订单，生成一张销售（AR）订单候选：5 件，单价 30，税码取该商品的默认税码；订单号留空由你填写。",
      en: "Demo script: a sales order becomes an AR order candidate: 5 units at 30, using the product's default tax code; you fill in the order number.",
    },
  },
  {
    match: /报价|quotation|\bquote\b/iu,
    kind: "quote",
    side: "AR",
    quantity: "5",
    unitPrice: "30",
    explanation: {
      zh: "演示脚本：给客户报价，生成一张销售报价候选：5 件，单价 30，税码取该商品的默认税码，有效期 30 天；报价单号留空由你填写。",
      en: "Demo script: a quotation becomes a sales quote candidate: 5 units at 30, using the product's default tax code, valid for 30 days; you fill in the quote number.",
    },
  },
];

/** Named in the prompt first, otherwise the lowest code; null when none has the side. */
export function demoPick(
  items: AiIntentContext["parties"],
  side: "AP" | "AR",
  prompt: string,
): string | null {
  const eligible = items
    .filter((item) => item.sides.includes(side))
    .sort((a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : 0));
  return (eligible.find((item) => prompt.includes(item.name)) ?? eligible[0])?.code ?? null;
}

export function demoTradeIntentAnswer(
  script: DemoTradeIntentScript,
  prompt: string,
  context: AiIntentContext,
  language: DemoLanguage,
): string {
  if (script.kind === "count") return demoCountAnswer(prompt, context, language);
  if (script.kind === "settlement") {
    const party = demoPick(context.parties, script.side, prompt);
    return demoSettlementAnswer(script, prompt, party, language);
  }
  if (script.kind === "redirect")
    return JSON.stringify({
      kind: "unsupported",
      reason: aiIntentRedirects[language][script.reason],
    });
  return JSON.stringify({
    kind: script.kind,
    ...(script.kind === "order" && { side: script.side }),
    party: demoPick(context.parties, script.side, prompt),
    lines: [
      {
        product: demoPick(context.products, script.side, prompt),
        quantity: script.quantity,
        unitPrice: script.unitPrice,
      },
    ],
    explanation: script.explanation[language],
  });
}
