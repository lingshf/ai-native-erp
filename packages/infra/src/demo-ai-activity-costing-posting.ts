import type { CostingPostingContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type ActivityContext = Extract<CostingPostingContext, { sourceType: "activityCosting" }>;

function journalSentence(language: DemoLanguage, { period, lines, amounts }: ActivityContext) {
  const pools = lines.filter((line) => line.side === "credit").length;
  if (language === "zh")
    return `这张作业成本法成本结转凭证属于 ${period} 期间，共 ${lines.length} 行：借记在产品 ${amounts.totalCost} 元，${pools} 个作业成本库按各自的成本分别贷记，借贷相等。`;
  return `This activity-based costing journal for ${period} has ${lines.length} lines: work in process is debited with ${amounts.totalCost} and each of ${pools} activity cost pool${pools === 1 ? " is" : "s are"} credited with its own cost, so debits equal credits.`;
}

/** The products' shown allocations; the rounding sentence only when they differ from the total. */
function roundingSentence(language: DemoLanguage, { amounts }: ActivityContext) {
  const { allocatedShown, roundingAdjustment } = amounts;
  const zh = language === "zh";
  if (/^-?0\.00$/u.test(roundingAdjustment))
    return zh
      ? `各产品显示的分配额合计 ${allocatedShown} 元，与入账合计相等。`
      : ` The products' shown allocations sum to ${allocatedShown}, equal to the amount posted.`;
  return zh
    ? `各产品显示的分配额合计 ${allocatedShown} 元，与入账合计相差尾差 ${roundingAdjustment} 元；尾差只在摘要中说明，不入账。`
    : ` The products' shown allocations sum to ${allocatedShown}, a rounding of ${roundingAdjustment} from the amount posted; the rounding is only explained, never posted.`;
}

/**
 * GL-COST-03 §7 (D1060): the demo interpretation of a planned activity costing posting, quoting the
 * context's own figures. An invalid preview is refused before this is reached.
 */
export function demoActivityCostingPosting(context: ActivityContext): Script {
  const filled = (language: DemoLanguage) =>
    journalSentence(language, context) + roundingSentence(language, context);
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}`,
      principles:
        "会计原理：作业成本法先把制造费用归集到各作业成本库，再按成本动因分配给产品。期末用一张凭证把各成本库的成本结转到在产品：借记在产品，贷记各作业成本库。总账没有产品维度，产品分配额只在摘要中列示。凭证借贷相等；冲销时生成一张方向相反的凭证，原凭证不改。",
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}`,
      principles:
        "Accounting principles: activity-based costing gathers overhead in activity cost pools and assigns it to products by cost driver. One journal at period end carries the pools' costs to work in process: debit work in process; credit each activity cost pool. The general ledger has no product dimension, so the products' allocations appear only in the summary. The debits equal the credits; a reversal posts a journal on the opposite sides and leaves the original unchanged.",
    },
  };
}
