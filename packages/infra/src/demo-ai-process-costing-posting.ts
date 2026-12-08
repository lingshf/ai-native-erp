import type { CostingPostingContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type ProcessContext = Extract<CostingPostingContext, { sourceType: "processCosting" }>;

/** A shown amount ("200.00") as an integer of the same scale, to compare two of the context's own. */
const units = (amount: string) => BigInt(amount.replace(".", ""));

const methodName = {
  zh: { weightedAverage: "加权平均法", fifo: "先进先出法" },
  en: { weightedAverage: "the weighted average method", fifo: "the FIFO method" },
} as const;

function journalSentence(language: DemoLanguage, context: ProcessContext) {
  const { period, method, lines, amounts } = context;
  const name = methodName[language][method];
  if (language === "zh")
    return `这张分步法成本结转凭证属于 ${period} 期间，采用${name}，共 ${lines.length} 行。本期材料 ${amounts.currentMaterials} 元、加工成本 ${amounts.currentConversion} 元与期初在产品 ${amounts.openingWip} 元合计 ${amounts.totalCost} 元，完工产品成本 ${amounts.completed} 元借记产成品，本期材料与加工成本分别贷记。`;
  return `This process costing journal for ${period} uses ${name} in ${lines.length} lines. Materials ${amounts.currentMaterials}, conversion ${amounts.currentConversion} and opening work in process ${amounts.openingWip} total ${amounts.totalCost}; the completed ${amounts.completed} is debited to finished goods and the period's costs are credited. `;
}

/** The work in process line's three states: debited, credited, or absent when nothing changed. */
function workInProcessSentence(language: DemoLanguage, { amounts }: ProcessContext) {
  const { postedEndingWip, openingWip } = amounts;
  const gap = units(postedEndingWip) - units(openingWip);
  const zh = language === "zh";
  if (gap > 0n)
    return zh
      ? `期末在产品按 ${postedEndingWip} 元入账，高于期初 ${openingWip} 元，差额借记在产品。`
      : `Work in process is carried at ${postedEndingWip}, above the opening ${openingWip}, so the increase is debited to it.`;
  if (gap < 0n)
    return zh
      ? `期末在产品按 ${postedEndingWip} 元入账，低于期初 ${openingWip} 元，差额贷记在产品。`
      : `Work in process is carried at ${postedEndingWip}, below the opening ${openingWip}, so the decrease is credited to it.`;
  return zh
    ? `期末在产品按 ${postedEndingWip} 元入账，与期初相等，凭证没有在产品行。`
    : `Work in process is carried at ${postedEndingWip}, equal to the opening amount, so the journal has no work in process line.`;
}

/** Only when the rounding is not zero; it never assumes a work in process line exists. */
function roundingSentence(language: DemoLanguage, { amounts }: ProcessContext) {
  const { roundingAdjustment, endingWip } = amounts;
  if (units(roundingAdjustment) === 0n) return "";
  return language === "zh"
    ? `为使借贷相等，期末在产品按总成本减完工成本入账，与计算器显示的 ${endingWip} 元相差尾差 ${roundingAdjustment} 元。`
    : ` So debits equal credits, it is carried at total cost less completed cost: a rounding of ${roundingAdjustment} from the calculator's ${endingWip}.`;
}

/**
 * GL-COST-02 §7 (D1057): the demo interpretation of a planned process costing posting, quoting the
 * context's own figures. An invalid preview is refused before this is reached.
 */
export function demoProcessCostingPosting(context: ProcessContext): Script {
  const filled = (language: DemoLanguage) =>
    journalSentence(language, context) +
    workInProcessSentence(language, context) +
    roundingSentence(language, context);
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}`,
      principles:
        "会计原理：分步法按生产步骤归集成本，期末按约当产量把总成本分给完工产品与期末在产品，再用一张凭证结转到总账：借记产成品，贷记原材料与加工成本，在产品按期末与期初之差借记或贷记。凭证借贷相等；冲销时生成一张方向相反的凭证，原凭证不改。",
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}`,
      principles:
        "Accounting principles: process costing gathers costs by production step, splits the total between completed units and ending work in process by equivalent units, and one journal at period end carries them to the general ledger: debit finished goods; credit raw materials and conversion cost; debit or credit work in process with its change. The debits equal the credits; a reversal posts a journal on the opposite sides and leaves the original unchanged.",
    },
  };
}
