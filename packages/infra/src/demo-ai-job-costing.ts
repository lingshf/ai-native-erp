import type { JobCostingContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Figures = JobCostingContext["result"];

/** The rate, the applied total and where the job costs sit, quoting the context's strings. */
function costsSentence(language: DemoLanguage, figures: Figures) {
  const { predeterminedRate, totals, workInProcess, costOfGoodsSold } = figures;
  const inProcess = figures.jobs.filter((job) => job.status === "inProcess").map((j) => j.job);
  const zh = language === "zh";
  const head = zh
    ? `预定分配率为每工时 ${predeterminedRate} 元，各订单已分配制造费用合计 ${totals.appliedOverhead} 元，调整前销售成本 ${costOfGoodsSold} 元。`
    : `The predetermined rate is ${predeterminedRate} per hour; the jobs absorbed ${totals.appliedOverhead} of overhead and cost of goods sold before adjustment is ${costOfGoodsSold}. `;
  if (inProcess.length === 0) return head;
  return zh
    ? `${head}在产订单 ${inProcess.join("、")} 的成本 ${workInProcess} 元留在在产品，不进入本期销售成本。`
    : `${head}In-process ${inProcess.join(", ")} keep ${workInProcess} in WIP, outside this period's cost of goods sold. `;
}

/**
 * What the difference means and where it goes. The zero branch is the same text for any input
 * (D1031): it only says actual equals applied and cost of goods sold is not adjusted.
 */
function differenceSentence(language: DemoLanguage, figures: Figures) {
  const { actualOverhead, overheadDifference, adjustedCostOfGoodsSold } = figures;
  const zh = language === "zh";
  if (figures.differenceEffect === "zero")
    return zh
      ? "实际制造费用与已分配数相等，销售成本不调整。"
      : "Actual overhead equals the overhead applied, so cost of goods sold is not adjusted.";
  if (figures.differenceEffect === "under")
    return zh
      ? `实际制造费用 ${actualOverhead} 元高于按预定率分配的数，少分配 ${overheadDifference} 元，全部转入销售成本，调整后销售成本 ${adjustedCostOfGoodsSold} 元。`
      : `Actual overhead of ${actualOverhead} is above the amount applied: ${overheadDifference} is under-applied and closes to cost of goods sold, adjusted to ${adjustedCostOfGoodsSold}.`;
  return zh
    ? `实际制造费用 ${actualOverhead} 元低于按预定率分配的数，多分配 ${overheadDifference} 元，冲减销售成本，调整后销售成本 ${adjustedCostOfGoodsSold} 元。`
    : `Actual overhead of ${actualOverhead} is below the amount applied: the over-applied ${overheadDifference} reduces cost of goods sold, adjusted to ${adjustedCostOfGoodsSold}.`;
}

/**
 * FAMA-29 (D1031): the demo interpretation of job order costing, quoting the context's own
 * figures and stating only what they show. Every valid input has figures: there is no refusal.
 */
export function demoJobCosting({ result }: Pick<JobCostingContext, "result">): Script {
  const filled = (language: DemoLanguage) =>
    costsSentence(language, result) + differenceSentence(language, result);
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}`,
      principles:
        "会计原理：预定分配率用年初的预计制造费用除以预计工时，产品完工就能及时定价，也平滑了季节波动。分批法为每张订单设一张分批成本单，直接材料、直接人工直接计入，制造费用按工时 × 预定分配率分配。期末实际数高于已分配数为少分配，低于为多分配；简化法把差额全部转入销售成本，按比例分摊法则在在产品、产成品与销售成本之间分配。与 MA-8 分步法对照：分批法的成本对象是订单，在产订单的成本全额留在在产品；分步法的成本对象是生产步骤，按约当产量在完工与在产品之间分配。",
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}`,
      principles:
        "Accounting principles: the predetermined rate is budgeted overhead over budgeted hours, set at the start of the year so jobs can be priced at once and seasonal swings are smoothed. Each job has a job cost sheet: direct materials and labour go on directly, overhead at hours × the rate. Actual overhead above the amount applied is under-applied, below it over-applied; the simple method closes the difference to cost of goods sold, proration spreads it over WIP, finished goods and COGS. Versus MA-8 process costing: here the cost object is the job and an unfinished job stays in WIP in full; there it is the process step, split by equivalent units.",
    },
  };
}
