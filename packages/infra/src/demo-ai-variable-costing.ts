import type { VariableCostingContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Result = VariableCostingContext["result"];

const isPositive = (amount: string) => /[1-9]/u.test(amount) && !amount.startsWith("-");
const magnitude = (amount: string) => amount.replace(/^-/u, "");

/** Both profits, and which is higher only from `direction` (S56 rule 7). */
function profitSentence(language: DemoLanguage, result: Result) {
  const variable = result.variableCosting.operatingProfit;
  const absorption = result.absorptionCosting.operatingProfit;
  const gap = magnitude(result.difference);
  if (language === "zh") {
    const lead = `变动成本法利润 ${variable} 元，完全成本法利润 ${absorption} 元，`;
    if (result.direction === "equal") return `${lead}两法利润相同。`;
    return `${lead}完全成本法${result.direction === "absorptionHigher" ? "高" : "低"} ${gap} 元。`;
  }
  const lead = `Variable costing profit is ${variable} and absorption costing profit ${absorption}; `;
  if (result.direction === "equal") return `${lead}the two are equal. `;
  const side = result.direction === "absorptionHigher" ? "higher" : "lower";
  return `${lead}absorption costing is ${gap} ${side}. `;
}

/** The two balances, reported as they are, without inferring a release or a deferral. */
function balanceSentence(language: DemoLanguage, { beginningFixed, endingFixed }: Result) {
  return language === "zh"
    ? `存货中的固定制造费用：期初 ${beginningFixed} 元，期末 ${endingFixed} 元。`
    : `Fixed overhead in inventory: ${beginningFixed} at the beginning, ${endingFixed} at the end. `;
}

/** Each source of the difference only when its own amount is above 0 (S56 rule 7). */
function sourceSentences(language: DemoLanguage, result: Result) {
  const { retainedCurrentFixed: retained, releasedFixed: released } = result;
  const zh = language === "zh";
  const retainedText = !isPositive(retained)
    ? ""
    : zh
      ? `本期固定制造费用中有 ${retained} 元留在期末存货中，推迟到以后期间。`
      : `${retained} of this period's fixed overhead stays in ending inventory, deferred to later periods. `;
  const releasedText = !isPositive(released)
    ? ""
    : zh
      ? `期初存货带来的上期固定制造费用 ${released} 元在本期释放进销货成本。`
      : `${released} of prior-period fixed overhead in beginning inventory is released into cost of goods sold. `;
  return retainedText + releasedText;
}

/** The identity on the two balances, quoted only when the profits differ. */
function differenceSentence(language: DemoLanguage, result: Result) {
  if (result.direction === "equal") return "";
  const { difference, endingFixed, beginningFixed } = result;
  return language === "zh"
    ? `差额 ${difference} 元 = 期末 ${endingFixed} 元 − 期初 ${beginningFixed} 元。`
    : `The difference ${difference} = ${endingFixed} at the end − ${beginningFixed} at the beginning.`;
}

const principles = {
  zh: "会计原理：变动成本法把固定制造费用全部计入当期费用；完全成本法把它计入产品成本，随存货结转。两法利润之差等于期末与期初存货中固定制造费用之差，方向只看这个差额。本页先进先出，并假设期初单位变动成本与本期相同；只计算，不记账。",
  en: "Accounting principles: variable costing expenses all fixed manufacturing overhead in the period; absorption costing puts it into product cost, carried with inventory. The profits differ by the change in fixed overhead held in inventory, and only that change sets the direction. First in, first out, with beginning inventory's unit variable cost equal to this period's. Nothing is posted.",
};

/**
 * FAMA-39 (D1090): the demo interpretation of variable against absorption costing, quoting only
 * the context's own figures; one branch per `direction`, each source sentence on its own condition.
 */
export function demoVariableCosting({ result }: Pick<VariableCostingContext, "result">): Script {
  const filled = (language: DemoLanguage) =>
    profitSentence(language, result) +
    balanceSentence(language, result) +
    sourceSentences(language, result) +
    differenceSentence(language, result);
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
