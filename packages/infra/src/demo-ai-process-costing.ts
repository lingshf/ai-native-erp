import type { ProcessCostingContext } from "@erp/core/application";
import {
  type ProcessCostingClaims,
  processCostingClaims,
} from "@erp/core/contracts/process-costing";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Figures = Extract<ProcessCostingContext["result"], { status: "value" }>;
type Average = Figures["weightedAverage"]["completed"]["averageUnitCost"];

const shown = (cost: Average) => (cost.status === "value" ? cost.value : undefined);

/** The two methods' cost per unit completed, or that nothing was completed this month. */
function completedSentence(
  language: DemoLanguage,
  { weightedAverage, fifo }: Figures,
  { openingWip }: ProcessCostingClaims,
) {
  const average = shown(weightedAverage.completed.averageUnitCost);
  if (average === undefined)
    return language === "zh"
      ? "本月无完工产品，所以没有完工产品平均单位成本。"
      : "No units were completed this month, so there is no cost per unit completed. ";
  const first = fifo.status === "value" ? shown(fifo.completed.averageUnitCost) : undefined;
  if (first === undefined)
    return language === "zh"
      ? `加权平均法下完工产品平均单位成本 ${average} 元；先进先出法本月不适用。`
      : `The weighted-average cost per unit completed is ${average}; FIFO does not apply this month. `;
  const perUnit = fifo.status === "value" ? fifo.unitCost.total : "";
  return bothCompletedSentence(language, { average, first, perUnit }, openingWip);
}

/** D1158 ③ (MA8-1): FIFO's two unit costs differ in kind only when there was opening work. */
function bothCompletedSentence(
  language: DemoLanguage,
  { average, first, perUnit }: { average: string; first: string; perUnit: string },
  openingWip: boolean,
) {
  if (language === "zh") {
    const lead = `完工产品平均单位成本：加权平均法 ${average} 元，先进先出法 ${first} 元。`;
    return openingWip
      ? `${lead}先进先出法的约当产量单位成本 ${perUnit} 元只按本月成本计算，与 ${first} 元口径不同：后者把月初在产品的成本也摊进了完工产品。`
      : `${lead}没有月初在产品，两种方法都只分配本月成本，先进先出法的约当产量单位成本 ${perUnit} 元就是完工产品的单位成本。`;
  }
  const lead = `Cost per unit completed: ${average} by weighted average and ${first} by FIFO. `;
  return openingWip
    ? `${lead}FIFO's cost per equivalent unit, ${perUnit}, covers this month's costs only; ${first} is measured differently, as it also spreads the opening work's cost over the units completed. `
    : `${lead}There is no opening work in process, so both methods share out only this month's costs, and FIFO's cost per equivalent unit, ${perUnit}, is the cost per unit completed. `;
}

/** Each method's ending work in process, quoted as the context's own strings ("10380.00"). */
function endingSentence(language: DemoLanguage, { weightedAverage, fifo }: Figures) {
  const average = weightedAverage.endingWip.total;
  if (fifo.status !== "value")
    return language === "zh"
      ? `月末在产品成本 ${average} 元。`
      : `Ending work in process is ${average}. `;
  if (average === fifo.endingWip.total)
    return language === "zh"
      ? `两种方法的月末在产品成本都是 ${average} 元。`
      : `Ending work in process is ${average} by both methods. `;
  return language === "zh"
    ? `月末在产品成本：加权平均法 ${average} 元，先进先出法 ${fifo.endingWip.total} 元。`
    : `Ending work in process: ${average} by weighted average and ${fifo.endingWip.total} by FIFO. `;
}

/** D1158 ③ (MA8-2): how the two methods split the one total cost; an invalid result keeps `different`. */
const allocationSentences = {
  zh: {
    different: "两种方法分配的是同一笔总成本，只是在完工产品与月末在产品之间分法不同。",
    same: "两种方法分配的是同一笔总成本，本例在完工产品与月末在产品之间的分法也完全相同。",
    fifoNotApplicable: "本月先进先出法不适用，只按加权平均法分配总成本。",
  },
  en: {
    different:
      "Both methods share out the same total cost; they only split it differently between the units completed and the work still in process.",
    same: "Both methods share out the same total cost, and here they split it the same way between the units completed and the work still in process.",
    fifoNotApplicable:
      "FIFO does not apply this month, so only the weighted-average method shares out the total cost.",
  },
} as const;

/** D1158 ③ (MA8-3): the general principle, conditional on the opening work's unit cost. */
const principles = {
  zh: "会计原理：两种方法差在月初在产品成本是否与本月成本混合平均。加权平均法把月初成本与本月成本合在一起，按全部约当产量求一个单位成本；先进先出法先把月初在产品做完，单位成本只用本月成本除以本月约当产量。月初在产品的单位成本与本月不同时，两种方法的单位成本可能不同；没有月初在产品时，两者相同。",
  en: "Accounting principles: the methods differ in whether the opening work's cost is averaged together with this month's costs. Weighted average pools both and divides by all equivalent units; FIFO finishes the opening work first and divides only this month's costs by this month's equivalent units. When the opening work's unit cost differs from this month's, the unit costs may differ; with no opening work, they are the same.",
} as const;

/**
 * FAMA-17 (D937): the demo interpretation of process costing, quoting the context's own figures.
 * An invalid result has no figures, so only the general explanation is given. What it may claim
 * about the two methods comes from `processCostingClaims` alone (D1158 ③).
 */
export function demoProcessCosting({
  inputs,
  result,
}: Pick<ProcessCostingContext, "inputs" | "result">): Script {
  const claims = result.status === "value" ? processCostingClaims(inputs) : undefined;
  const filled = (language: DemoLanguage) =>
    claims && result.status === "value"
      ? completedSentence(language, result, claims) + endingSentence(language, result)
      : "";
  const split = (language: DemoLanguage) =>
    allocationSentences[language][claims?.allocation ?? "different"];
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}${split("zh")}`,
      principles: principles.zh,
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}${split("en")}`,
      principles: principles.en,
    },
  };
}
