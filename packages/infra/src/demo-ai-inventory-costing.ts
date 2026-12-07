import type { InventoryCostingContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Figures = Extract<InventoryCostingContext["result"], { status: "value" }>;
type Method = "fifo" | "weightedAverage" | "movingAverage";

const methodNames: Record<DemoLanguage, Record<Method, string>> = {
  zh: { fifo: "先进先出", weightedAverage: "月末一次加权平均", movingAverage: "移动加权平均" },
  en: {
    fifo: "first in, first out",
    weightedAverage: "the monthly weighted average",
    movingAverage: "the moving average",
  },
};

/** Each method's cost of goods sold, quoted as the context's own strings ("39350.00"). */
function costsSentence(language: DemoLanguage, figures: Figures) {
  const names = methodNames[language];
  const { available, fifo, weightedAverage, movingAverage } = figures;
  return language === "zh"
    ? `可供发出成本 ${available.cost} 元；发出成本：${names.fifo} ${fifo.costOfGoodsSold} 元，${names.weightedAverage} ${weightedAverage.costOfGoodsSold} 元，${names.movingAverage} ${movingAverage.costOfGoodsSold} 元。每种方法的发出成本与期末存货之和都是 ${available.cost} 元（未舍入值），方法只决定这笔成本在本月与期末之间怎么分。`
    : `The cost available is ${available.cost}; cost of goods sold is ${fifo.costOfGoodsSold} under ${names.fifo}, ${weightedAverage.costOfGoodsSold} under ${names.weightedAverage} and ${movingAverage.costOfGoodsSold} under ${names.movingAverage}. For each method cost of goods sold and ending inventory add up to ${available.cost} (unrounded): the method only splits that cost between the month and the closing stock. `;
}

/** A shown amount ("39350.00") in whole cents, so large amounts compare exactly. */
const cents = (amount: string) => BigInt(amount.replace(".", ""));

/**
 * Where first in, first out ranks among the three methods, read from the result alone. The rank
 * also depends on the opening stock's cost and when each issue happens, so no price trend is
 * inferred from it (review of #694).
 */
function rankSentence(language: DemoLanguage, { fifo, weightedAverage, movingAverage }: Figures) {
  const fifoCost = cents(fifo.costOfGoodsSold);
  const others = [weightedAverage, movingAverage].map((m) => cents(m.costOfGoodsSold));
  const caveat =
    language === "zh"
      ? "这个顺序只由本组结果得出，不能据此判断采购单价在涨还是在跌：它还取决于期初存货的单价和每次发出的时点。"
      : "This order is read from the result alone and says nothing about whether purchase prices rose or fell: it also depends on the opening stock's unit cost and when each issue happens. ";
  if (others.every((cost) => fifoCost < cost))
    return language === "zh"
      ? `本组结果中先进先出的发出成本最低，期末存货 ${fifo.endingInventory} 元与毛利 ${fifo.grossProfit} 元最高。${caveat}`
      : `Here first in, first out has the lowest cost of goods sold, and its ending inventory (${fifo.endingInventory}) and gross profit (${fifo.grossProfit}) are the highest. ${caveat}`;
  if (others.every((cost) => fifoCost > cost))
    return language === "zh"
      ? `本组结果中先进先出的发出成本 ${fifo.costOfGoodsSold} 元最高、毛利 ${fifo.grossProfit} 元最低，与先进先出最低时的顺序反转。${caveat}`
      : `Here first in, first out has the highest cost of goods sold (${fifo.costOfGoodsSold}) and the lowest gross profit (${fifo.grossProfit}): the order reverses from when it is the lowest. ${caveat}`;
  return language === "zh"
    ? `本组结果中先进先出的发出成本既不是唯一最低也不是唯一最高。${caveat}`
    : `Here first in, first out is neither the only lowest nor the only highest cost of goods sold. ${caveat}`;
}

/**
 * FAMA-20 (D958): the demo interpretation of the inventory costing comparison, quoting the
 * context's own figures. An invalid result has no figures, so only the general explanation is given.
 */
export function demoInventoryCosting({ result }: Pick<InventoryCostingContext, "result">): Script {
  const filled = (language: DemoLanguage) =>
    result.status === "value"
      ? costsSentence(language, result) + rankSentence(language, result)
      : "";
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}两种平均法的单价与金额各自从精确值四舍五入：展示单价乘以数量可能与展示的发出成本不等，差额随数量变化，数量大时可能远超几分；这与发出成本加期末存货可能与可供发出成本差 0.01 是两回事。`,
      principles:
        "会计原理：存货发出计价是对实物流转的成本假设。先进先出假设先购入的先发出；月末一次加权平均以全月可供发出的平均单价计价；移动加权平均在每次购入后重算单价。计价方法一经确定，不得随意变更（一致性）。我国企业会计准则与 IFRS 都不允许后进先出。教材常见的“单价先舍入到分、期末存货倒挤”是另一种口径：本页每个金额都从精确值舍入一次，两者可能不等，差额随数量变化。",
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}The averages round each unit cost and amount on its own, from its exact value: a shown unit cost times a quantity can differ from the shown cost by an amount that varies with the quantity and can be far more than a few cents. That is a separate rule from cost of goods sold plus ending inventory missing the available cost by 0.01.`,
      principles:
        "Accounting principles: a costing method is an assumption about the flow of costs. First in, first out assumes the oldest units go first; the monthly weighted average prices every issue at the month's average; the moving average recomputes the unit cost after each purchase. Once chosen, a method must not be changed at will (consistency). Neither PRC standards nor IFRS allow last in, first out. Textbooks often round the unit cost first and take ending inventory as the balancing figure; this page rounds each amount once from its exact value, so the two may differ by an amount that varies with the quantity.",
    },
  };
}
