import {
  type EconomicOrderQuantityClaims,
  type EconomicOrderQuantityContext,
  economicOrderQuantityInputClaims,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<EconomicOrderQuantityContext, "input" | "result">;
type Sentence = (
  language: DemoLanguage,
  context: Context,
  claims: EconomicOrderQuantityClaims,
) => string;

/** The order quantity, then why this whole number, from the gate only. */
const quantitySentence: Sentence = (language, { result }, claims) => {
  const zh = language === "zh";
  const opening = zh
    ? `经济订货量 ${result.quantity} 件，每年约订 ${result.orders} 次。`
    : `Order ${result.quantity} units at a time, about ${result.orders} orders a year. `;
  const why = [
    claims.ordersOne &&
      (zh
        ? "按公式不足 1 件，按 1 件订货。"
        : "The formula gives less than one unit, so one is ordered. "),
    claims.comparesNeighbours &&
      (zh
        ? "Q* 不是整数，比较相邻两个整数批量的总成本后取 Q。"
        : "Q* is not whole, so the two neighbouring whole quantities are compared by total cost. "),
    claims.tieTakesSmaller &&
      (zh
        ? "两个相邻批量总成本相等，取较小的 Q。"
        : "The two cost exactly the same; the smaller is taken. "),
  ];
  return opening + why.filter(Boolean).join("");
};

/** The annual costs and total, with balance and safety stock only when the gate allows. */
const costSentence: Sentence = (language, { result }, claims) => {
  const zh = language === "zh";
  const costs = zh
    ? `每年订货成本 ${result.orderingCost} 元、储存成本 ${result.holdingCost} 元、安全库存储存成本 ${result.safetyStockCost} 元，合计 ${result.total} 元（合计按精确值舍入一次）。`
    : `A year's ordering cost is ${result.orderingCost}, holding ${result.holdingCost} and safety stock ${result.safetyStockCost}: ${result.total} in total, its exact sum rounded once. `;
  const balanced =
    claims.costsBalanced &&
    (zh
      ? "在经济订货量处，订货成本恰好等于储存成本。"
      : "At this quantity ordering exactly equals holding. ");
  const safety =
    claims.safetyStockAddsCost &&
    (zh
      ? `安全库存每年增加储存成本 ${result.safetyStockCost} 元，但不改变经济订货量。`
      : `Safety stock adds ${result.safetyStockCost} of holding a year but does not change the quantity. `);
  return costs + (balanced || "") + (safety || "");
};

/** The reorder point from the lead-time demand and the safety stock. */
const reorderSentence: Sentence = (language, { input, result }, claims) => {
  const zh = language === "zh";
  const point = zh
    ? `交货期需求 ${result.leadDemand} 件，加安全库存 ${input.safetyStock} 件，再订货点 ${result.reorderPoint} 件。`
    : `Lead-time demand is ${result.leadDemand} units; with ${input.safetyStock} of safety stock the reorder point is ${result.reorderPoint}. `;
  const roundedUp =
    claims.leadDemandRoundedUp &&
    (zh
      ? "交货期需求不是整数，再订货点向上取整。"
      : "The lead-time demand is not whole, so it is rounded up. ");
  return point + (roundedUp || "");
};

/** What the custom quantity costs more, or that it costs the same to the cent. */
const customSentence: Sentence = (language, { input, result }, claims) => {
  if (!result.custom) return "";
  const zh = language === "zh";
  const quantity = input.customQuantity;
  if (claims.customCostsMore)
    return zh
      ? `自定批量 ${quantity} 件每年合计 ${result.custom.total} 元，多花 ${result.custom.extra} 元。`
      : `A custom order of ${quantity} costs ${result.custom.total} a year, ${result.custom.extra} more. `;
  if (claims.customSameToTheCent)
    return zh
      ? `自定批量 ${quantity} 件与经济订货量的年成本相同（到分）。`
      : `A custom order of ${quantity} costs the same a year to the cent. `;
  return zh
    ? `自定批量 ${quantity} 件就是经济订货量。`
    : `The custom order of ${quantity} is the economic order quantity itself. `;
};

const principles = {
  zh: "会计原理：年总成本 = 年需求 ÷ 批量 × 每次订货成本 + 批量 ÷ 2 × 单位年储存成本 + 安全库存 × 单位年储存成本；Q* = √(2DK/H)，取年成本最小的整数批量。再订货点 = 交货期需求（向上取整）+ 安全库存。本页只计算，不记账。",
  en: "Accounting principles: annual cost = demand ÷ quantity × order cost + quantity ÷ 2 × holding cost + safety stock × holding cost; Q* = √(2DK/H), and the whole quantity with the least annual cost is ordered. Reorder point = lead-time demand, rounded up, + safety stock. Nothing is posted.",
};

/**
 * FAMA-49 (D1142 ⑤): the demo interpretation of MA-20, quoting only the context's own figures and
 * saying each claim only when `economicOrderQuantityClaims` allows it (S61 rules 23 and 27), in
 * the task book's order: the quantity, the costs, the reorder point, the custom quantity.
 */
export function demoEconomicOrderQuantity(context: Context): Script {
  const claims = economicOrderQuantityInputClaims(context);
  const sentences = [quantitySentence, costSentence, reorderSentence, customSentence];
  const filled = (language: DemoLanguage) =>
    sentences.map((sentence) => sentence(language, context, claims)).join("");
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}`,
      principles: principles.zh,
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}`,
      principles: principles.en,
    },
  };
}
