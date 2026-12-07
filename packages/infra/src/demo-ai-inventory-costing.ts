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

/** Whether first in, first out issued the cheapest or the dearest cost, and what that means. */
function trendSentence(language: DemoLanguage, { fifo, weightedAverage, movingAverage }: Figures) {
  const fifoCost = Number(fifo.costOfGoodsSold);
  const others = [weightedAverage, movingAverage].map((m) => Number(m.costOfGoodsSold));
  if (others.every((cost) => fifoCost < cost))
    return language === "zh"
      ? `购入单价在上涨：先进先出先发出较早、较便宜的批次，发出成本最低，期末存货 ${fifo.endingInventory} 元与毛利 ${fifo.grossProfit} 元最高；两种平均法居中。`
      : `Purchase prices are rising: first in, first out issues the older, cheaper layers first, so its cost of goods sold is the lowest and its ending inventory (${fifo.endingInventory}) and gross profit (${fifo.grossProfit}) the highest; the two averages fall in between. `;
  if (others.every((cost) => fifoCost > cost))
    return language === "zh"
      ? `购入单价在下跌，顺序反转：先进先出的发出成本 ${fifo.costOfGoodsSold} 元最高，毛利 ${fifo.grossProfit} 元最低；两种平均法居中。`
      : `Purchase prices are falling, so the order reverses: first in, first out now has the highest cost of goods sold (${fifo.costOfGoodsSold}) and the lowest gross profit (${fifo.grossProfit}); the two averages fall in between. `;
  return language === "zh"
    ? "各批单价相近，三种方法的差别很小。"
    : "The layers cost about the same, so the methods differ little. ";
}

/**
 * FAMA-20 (D958): the demo interpretation of the inventory costing comparison, quoting the
 * context's own figures. An invalid result has no figures, so only the general explanation is given.
 */
export function demoInventoryCosting({ result }: Pick<InventoryCostingContext, "result">): Script {
  const filled = (language: DemoLanguage) =>
    result.status === "value"
      ? costsSentence(language, result) + trendSentence(language, result)
      : "";
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}两种平均法的单价与金额各自四舍五入，单价乘以数量可能与发出成本差几分。`,
      principles:
        "会计原理：存货发出计价是对实物流转的成本假设。先进先出假设先购入的先发出；月末一次加权平均以全月可供发出的平均单价计价；移动加权平均在每次购入后重算单价。计价方法一经确定，不得随意变更（一致性）。我国企业会计准则与 IFRS 都不允许后进先出。教材常见的“单价先舍入到分、期末存货倒挤”是另一种口径：本页每个金额都从精确值舍入一次，两者可能相差几分。",
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}The averages round each unit cost and amount on its own, so a unit cost times a quantity can miss the cost by a few cents.`,
      principles:
        "Accounting principles: a costing method is an assumption about the flow of costs. First in, first out assumes the oldest units go first; the monthly weighted average prices every issue at the month's average; the moving average recomputes the unit cost after each purchase. Once chosen, a method must not be changed at will (consistency). Neither PRC standards nor IFRS allow last in, first out. Textbooks often round the unit cost first and take ending inventory as the balancing figure; this page rounds each amount once from its exact value, so the two may differ by a few cents.",
    },
  };
}
