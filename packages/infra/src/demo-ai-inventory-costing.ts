import type { InventoryCostingContext } from "@erp/core/application";
import { inventoryCostingClaims } from "@erp/core/contracts/inventory-costing";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Figures = Extract<InventoryCostingContext["result"], { status: "value" }>;
type Method = "fifo" | "weightedAverage" | "movingAverage";

const methodNames: Record<DemoLanguage, Record<Method, string>> = {
  zh: { fifo: "先进先出", weightedAverage: "月末一次加权平均", movingAverage: "移动加权平均" },
  en: {
    fifo: "first in, first out",
    weightedAverage: "monthly weighted average",
    movingAverage: "moving average",
  },
};

/** Each method's cost of goods sold, quoted as the context's own strings ("39350.00"). */
function costsSentence(language: DemoLanguage, figures: Figures) {
  const names = methodNames[language];
  const { available, fifo, weightedAverage, movingAverage } = figures;
  return language === "zh"
    ? `可供发出成本 ${available.cost} 元；发出成本：${names.fifo} ${fifo.costOfGoodsSold} 元，${names.weightedAverage} ${weightedAverage.costOfGoodsSold} 元，${names.movingAverage} ${movingAverage.costOfGoodsSold} 元。每种方法的发出成本与期末存货之和都是 ${available.cost} 元（未舍入值），方法只决定这笔成本在本月与期末之间怎么分。`
    : `Cost available ${available.cost}; cost of goods sold: ${names.fifo} ${fifo.costOfGoodsSold}, ${names.weightedAverage} ${weightedAverage.costOfGoodsSold}, ${names.movingAverage} ${movingAverage.costOfGoodsSold}. Each method only splits that cost between cost of goods sold and ending inventory (unrounded). `;
}

/**
 * Where first in, first out ranks among the three methods, read from the result alone. The rank
 * also depends on the opening stock's cost and when each issue happens, so no price trend is
 * inferred from it (review of #694). AUDIT-05 (D1152, FA8-2): when `pageRanks` marks no method the
 * three costs are equal (no issue this month included), so there is no order to qualify.
 * AUDIT-10 (D1159, FA8-1): with `noneIssued` the answer says they are equal because all are 0.00.
 */
function rankSentence(language: DemoLanguage, figures: Figures) {
  const { fifo } = figures;
  const { fifoPosition, pageRanks, noneIssued } = inventoryCostingClaims(figures);
  if (noneIssued)
    return language === "zh"
      ? "本月没有发出，三种方法的发出成本都是 0.00 元，没有高低可比。"
      : "Nothing is issued this month, so all three methods give a cost of goods sold of 0.00 and there is no order to compare. ";
  if (Object.keys(pageRanks).length === 0)
    return language === "zh"
      ? "三种方法的发出成本相等，本组结果没有高低顺序。"
      : "All three methods give the same cost of goods sold, so this result shows no order. ";
  const caveat =
    language === "zh"
      ? "这个顺序只由本组结果得出，不能据此判断采购单价在涨还是在跌：它还取决于期初存货的单价和每次发出的时点。"
      : "The order comes from this result, not a price trend: opening unit cost and issue timing also matter. ";
  if (fifoPosition === "uniqueLowest")
    return language === "zh"
      ? `本组结果中先进先出的发出成本最低，期末存货 ${fifo.endingInventory} 元与毛利 ${fifo.grossProfit} 元最高。${caveat}`
      : `Here first in, first out has the lowest cost of goods sold and the highest ending inventory (${fifo.endingInventory}) and gross profit (${fifo.grossProfit}). ${caveat}`;
  if (fifoPosition === "uniqueHighest")
    return language === "zh"
      ? `本组结果中先进先出的发出成本 ${fifo.costOfGoodsSold} 元最高、毛利 ${fifo.grossProfit} 元最低，与先进先出最低时的顺序反转。${caveat}`
      : `Here first in, first out has the highest cost of goods sold (${fifo.costOfGoodsSold}) and the lowest gross profit (${fifo.grossProfit}): the order reverses. ${caveat}`;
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
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}Averages round unit costs and amounts separately, so unit cost × quantity can miss the shown cost by an amount that varies with the quantity.`,
      principles:
        "Accounting principles: each method assumes a cost flow: first in, first out issues the oldest units first, the monthly weighted average uses the month's average, the moving average recomputes after each purchase. Do not change a chosen method at will (consistency). Neither PRC standards nor IFRS allow last in, first out. Textbooks round the unit cost first and back into ending inventory; this page rounds each amount once.",
    },
  };
}
