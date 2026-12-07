import type { BudgetContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoFitted } from "./demo-ai-list.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Row = BudgetContext["rows"][number];

const unfavourable: Record<DemoLanguage, string> = { zh: "（不利）", en: " (unfavourable)" };
/** The answer limit less the rest of the longest answer, principles included (D990). */
const rowsRoom: Record<DemoLanguage, number> = { zh: 950, en: 500 };

/** One row: budget, actual, variance and, when the budget is not zero, the rate. */
function rowItem(language: DemoLanguage, row: Row): string {
  const [budget, actual, variance] = [row.budget, row.actual, row.variance].map(demoAmount);
  const rate = row.rate === null ? "" : demoAmount(row.rate);
  const flag = row.verdict === "unfavourable" ? unfavourable[language] : "";
  if (language === "zh")
    return `${row.code} ${row.name}：预算 ${budget}，实际 ${actual}，差异 ${variance}${rate && `，差异率 ${rate}%`}${flag}`;
  return `${row.code} ${row.name}: budget ${budget}, actual ${actual}, variance ${variance}${rate && `, rate ${rate}%`}${flag}`;
}

function rowsSentence(language: DemoLanguage, rows: readonly Row[]): string {
  if (!rows.length) return "";
  const items = rows.map((row) => rowItem(language, row));
  return language === "zh"
    ? `逐行看：${demoFitted(items, rowsRoom.zh, "；", "zh")}。`
    : `Line by line: ${demoFitted(items, rowsRoom.en, "; ", "en")}. `;
}

/**
 * FAMA-10 (D892): the demo interpretation of budget against actual, quoting every row of the
 * context and marking the unfavourable ones; rows carry no category, so nothing is summed.
 */
export function demoBudgetInterpret({ rows }: Pick<BudgetContext, "rows">): Script {
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${rowsSentence("zh", rows)}差异 = 实际 − 预算：收入高于预算、费用低于预算是有利差异，反之是不利差异，相等为持平。先看金额最大的差异，再问原因——是销量、价格还是用量变了，然后决定是改进经营还是修正预算。`,
      principles:
        "管理会计原理：预算控制——预算是事前的计划，把实际与预算逐项比较、分析差异原因并采取行动，就是“计划—执行—检查—改进”的循环；差异本身不说明好坏的原因，只指出该去追问的地方。",
    },
    en: {
      text: `Demo interpretation: this is a demo template with only these numbers filled in, not a real analysis. ${rowsSentence("en", rows)}Variance = actual − budget: revenue above budget or expense below budget is favourable, the opposite is unfavourable, and equal is even. Start with the largest variances and ask why — volume, price or usage — then decide whether to change operations or revise the budget.`,
      principles:
        "Management accounting principles: budgetary control — a budget is the plan made in advance; comparing actual with budget line by line, finding the causes of variances and acting on them closes the plan–do–check–act loop. A variance does not explain itself; it points to where to ask.",
    },
  };
}
