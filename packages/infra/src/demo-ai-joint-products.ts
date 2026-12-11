import type { JointProductsContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Result = JointProductsContext["result"];
type Decision = Result["decisions"][number];

const product = (index: number) => `J${index + 1}`;
const unsigned = (amount: string) => amount.replace(/^-/u, "");

/** Each method's amount for every product, then the identity every method keeps. */
function methodsSentence(language: DemoLanguage, result: Result) {
  const zh = language === "zh";
  const list = (amounts: readonly string[]) =>
    amounts
      .map((a, k) => (zh ? `${product(k)} ${a} 元` : `${product(k)} ${a}`))
      .join(zh ? "，" : ", ");
  return zh
    ? `实物数量法：${list(result.physical)}；分离点售价法：${list(result.salesValue)}；可变现净值法：${list(result.netRealisable)}。每种方法分配的合计都等于联合成本 ${result.jointCost} 元。`
    : `Physical units: ${list(result.physical)}. Sales value at split-off: ${list(result.salesValue)}. Net realisable value: ${list(result.netRealisable)}. Each method's amounts add up to the joint cost, ${result.jointCost}. `;
}

/** Sameness only from `same`: all three, or each pair that is equal. */
function sameSentence(language: DemoLanguage, { same }: Result) {
  const zh = language === "zh";
  if (same.physicalSales && same.salesNrv)
    return zh ? "三种方法结果相同。" : "All three methods give the same result. ";
  const pairs = [
    [same.physicalSales, "实物数量法与分离点售价法", "Physical units and sales value"],
    [same.salesNrv, "分离点售价法与可变现净值法", "Sales value and net realisable value"],
    [same.physicalNrv, "实物数量法与可变现净值法", "Physical units and net realisable value"],
  ] as const;
  return pairs
    .filter(([equal]) => equal)
    .map(([, pairZh, pairEn]) => (zh ? `${pairZh}结果相同。` : `${pairEn} give the same result. `))
    .join("");
}

/** Where the differences come from: unit prices only when physical ≠ sales, processing when sales ≠ NRV. */
function causeSentence(language: DemoLanguage, { same }: Result) {
  const zh = language === "zh";
  const prices = same.physicalSales
    ? ""
    : zh
      ? "实物数量法与分离点售价法的差异来自各产品单价不同。"
      : "Physical units and sales value differ because the products' unit prices differ. ";
  const processing = same.salesNrv
    ? ""
    : zh
      ? "分离点售价法与可变现净值法的差异来自进一步加工改变了产品的价值。"
      : "Sales value and net realisable value differ because further processing changes the products' value. ";
  return prices + processing;
}

/** One sentence per decision, by its own choice; never from an allocation. */
function decisionSentence(language: DemoLanguage, { seq, increment, choice }: Decision) {
  const name = product(seq - 1);
  const gap = unsigned(increment);
  if (language === "zh") {
    if (choice === "process") return `${name} 进一步加工可多得 ${gap} 元，应进一步加工。`;
    if (choice === "sell") return `${name} 应在分离点出售，进一步加工会少得 ${gap} 元。`;
    return `${name} 加工与否无差别，增量为 ${gap} 元。`;
  }
  if (choice === "process") return `Processing ${name} further earns ${gap} more. `;
  if (choice === "sell")
    return `${name} should be sold at split-off; processing would earn ${gap} less. `;
  return `For ${name}, processing further makes no difference (increment ${gap}). `;
}

/** The decisions, then why the joint cost is irrelevant to them, only when there is one. */
function decisionsSentence(language: DemoLanguage, { decisions }: Result) {
  if (decisions.length === 0) return "";
  const each = decisions.map((d) => decisionSentence(language, d)).join("");
  return language === "zh"
    ? `${each}联合成本在分离点之前已经发生，加工与否都不改变它，所以联合成本与加工决策无关。`
    : `${each}The joint cost is incurred before split-off whatever is decided, so it is irrelevant to the processing decision.`;
}

const principles = {
  zh: {
    methods:
      "会计原理：联合成本在分离点之前发生，要分配到各联产品。实物数量法按分离点产量分配；分离点售价法按产量乘分离点单价分配；可变现净值法按产量乘加工后单价减加工成本分配，未加工的产品按分离点售价。每种方法都用最大余额法，合计都等于联合成本。",
    decision: "是否进一步加工只看增量收入减增量成本，与联合成本和分配方法无关。",
    posting: "本页只计算，不记账。",
  },
  en: {
    methods:
      "Accounting principles: the joint cost, incurred before split-off, is split by quantity, by sales value at split-off, or by net realisable value (final sales less further cost); largest-remainder splits keep each total equal to the joint cost. ",
    decision:
      "Processing further depends only on the increment, never on the joint cost or its split. ",
    posting: "Nothing is posted.",
  },
};

/** The principles; the decision rule only when there is a decision (D1130 ⑥, as in the text). */
function principlesFor(language: DemoLanguage, { decisions }: Result) {
  const { methods, decision, posting } = principles[language];
  return methods + (decisions.length === 0 ? "" : decision) + posting;
}

/**
 * FAMA-44 (D1130 ⑥): the demo interpretation of MA-18, quoting only the context's own figures;
 * each sentence of the claim list on its own condition (S59 rule 19).
 */
export function demoJointProducts({ result }: Pick<JointProductsContext, "result">): Script {
  const filled = (language: DemoLanguage) =>
    methodsSentence(language, result) +
    sameSentence(language, result) +
    causeSentence(language, result) +
    decisionsSentence(language, result);
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}`,
      principles: principlesFor("zh", result),
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}`,
      principles: principlesFor("en", result),
    },
  };
}
