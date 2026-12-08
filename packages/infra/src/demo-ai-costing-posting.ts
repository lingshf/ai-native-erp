import type { CostingPostingContext } from "@erp/core/application";
import { demoActivityCostingPosting } from "./demo-ai-activity-costing-posting.ts";
import { demoProcessCostingPosting } from "./demo-ai-process-costing-posting.ts";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type JobContext = Extract<CostingPostingContext, { sourceType: "jobCosting" }>;
type Amounts = JobContext["amounts"];

/** The journal's totals and where the job costs go, quoting the context's strings. */
function journalSentence(language: DemoLanguage, context: JobContext) {
  const { period, jobCount, lines, amounts } = context;
  const debit = lines.filter((line) => line.side === "debit").length;
  if (language === "zh")
    return `这张成本结转凭证属于 ${period} 期间，汇总 ${jobCount} 张订单，共 ${lines.length} 行，其中借方 ${debit} 行。直接材料 ${amounts.directMaterials} 元、直接人工 ${amounts.directLabour} 元与已分配制造费用 ${amounts.appliedOverhead} 元按订单状态结转：在产品 ${amounts.workInProcess} 元，产成品 ${amounts.finishedGoods} 元，调整前销售成本 ${amounts.costOfGoodsSold} 元。`;
  return `This cost transfer journal for ${period} sums ${jobCount} job${jobCount === 1 ? "" : "s"} in ${lines.length} lines, ${debit} of them debits. Direct materials of ${amounts.directMaterials}, direct labour of ${amounts.directLabour} and applied overhead of ${amounts.appliedOverhead} go by job status: ${amounts.workInProcess} to work in process, ${amounts.finishedGoods} to finished goods and ${amounts.costOfGoodsSold} to cost of goods sold before adjustment. `;
}

/** The overhead difference and its line; the zero branch is the same text for any input. */
function differenceSentence(language: DemoLanguage, amounts: Amounts) {
  const { actualOverhead, overheadDifference, adjustedCostOfGoodsSold } = amounts;
  const zh = language === "zh";
  if (amounts.differenceEffect === "zero")
    return zh
      ? "实际制造费用与已分配数相等，凭证里销售成本不调整。"
      : "Actual overhead equals the overhead applied, so the journal does not adjust cost of goods sold.";
  if (amounts.differenceEffect === "under")
    return zh
      ? `实际制造费用 ${actualOverhead} 元高于已分配数，少分配 ${overheadDifference} 元一并借记销售成本，调整后销售成本 ${adjustedCostOfGoodsSold} 元。`
      : `Actual overhead of ${actualOverhead} is above the amount applied: the under-applied ${overheadDifference} is debited to cost of goods sold as well, adjusted to ${adjustedCostOfGoodsSold}.`;
  return zh
    ? `实际制造费用 ${actualOverhead} 元低于已分配数，多分配 ${overheadDifference} 元冲减销售成本，调整后销售成本 ${adjustedCostOfGoodsSold} 元。`
    : `Actual overhead of ${actualOverhead} is below the amount applied: the over-applied ${overheadDifference} reduces cost of goods sold, adjusted to ${adjustedCostOfGoodsSold}.`;
}

/**
 * GL-COST-01 (D1051): the demo interpretation of a planned cost posting, quoting the context's own
 * figures and stating only what they show. An invalid preview is refused before this is reached.
 */
export function demoCostingPosting(context: CostingPostingContext): Script {
  if (context.sourceType === "processCosting") return demoProcessCostingPosting(context);
  if (context.sourceType === "activityCosting") return demoActivityCostingPosting(context);
  const filled = (language: DemoLanguage) =>
    journalSentence(language, context) + differenceSentence(language, context.amounts);
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}`,
      principles:
        "会计原理：分批法的成本先在成本子账里按订单归集，期末用一张凭证结转到总账：借记在产品、产成品与销售成本，贷记原材料、应付职工薪酬与制造费用。制造费用按预定分配率分配到订单，实际数与已分配数的差额用简化法全部转入销售成本。凭证借贷相等；冲销时生成一张方向相反的凭证，原凭证不改。",
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}`,
      principles:
        "Accounting principles: job order costing gathers costs by job in the cost subledger, and one journal at period end carries them to the general ledger: debit work in process, finished goods and cost of goods sold; credit raw materials, wages payable and overhead. Overhead reaches the jobs at the predetermined rate, and the simple method closes the whole difference between actual and applied overhead to cost of goods sold. The debits equal the credits; a reversal posts a journal on the opposite sides and leaves the original unchanged.",
    },
  };
}
