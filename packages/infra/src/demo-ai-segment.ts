import type { SegmentContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoFitted } from "./demo-ai-list.ts";
import { demoGrouped, demoMinorUnits, demoScale } from "./demo-ai-trade.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Input = Pick<SegmentContext, "columns" | "unassigned">;
/** The answer limit less the rest of the longest answer, principles included (D990). */
const columnsRoom: Record<DemoLanguage, number> = { zh: 880, en: 200 };

/** One column: its profit, or its expense when it has no revenue (a service department). */
function columnItem(language: DemoLanguage, column: Input["columns"][number]): string {
  const expenseOnly = demoMinorUnits(column.revenue) === 0n;
  const amount = demoAmount(expenseOnly ? column.expense : column.profit);
  if (language === "zh") return `${column.name}${expenseOnly ? "费用" : "利润"} ${amount}`;
  return `${column.name} ${expenseOnly ? "expense" : "profit"} ${amount}`;
}

/** Columns plus unassigned add up to the income statement's profit, at the amounts' own scale. */
function totalProfit({ columns, unassigned }: Input): string {
  const profits = [...columns.map((column) => column.profit), unassigned.profit];
  const total = profits.reduce((sum, profit) => sum + demoMinorUnits(profit), 0n);
  return demoGrouped(total, demoScale(unassigned.profit)).replace(/^-/u, "\u2212");
}

function figuresSentence(language: DemoLanguage, input: Input): string {
  const items = input.columns.map((column) => columnItem(language, column));
  const unassigned = demoAmount(input.unassigned.profit);
  const total = totalProfit(input);
  const separator = language === "zh" ? "，" : ", ";
  const columns = demoFitted(items, columnsRoom[language], separator, language);
  const listed = columns ? `${columns}${separator}` : "";
  return language === "zh"
    ? `本月${listed}未分配利润 ${unassigned}，合计利润 ${total}。`
    : `This month: ${listed}unassigned profit ${unassigned}; total profit ${total}.`;
}

/**
 * FAMA-10 (D892): the demo interpretation of a departmental P&L, quoting each column, the
 * unassigned amounts and their total from the context; nothing is allocated here.
 */
export function demoSegment(input: Input): Script {
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这张表的数字填进来，不是真实分析。${figuresSentence("zh", input)}利润为负的部门要看是收入不足还是费用偏高；行政等服务部门通常只有费用，把它的费用按人数等动因分摊给受益部门后，各部门利润才可比。“未分配”是没有填部门的收入和费用，各列加上它正好等于利润表。`,
      principles:
        "管理会计原理：责任会计与受益原则——按部门归集收入和费用来考核各责任中心；共同费用按受益程度（动因）分摊，分摊只在部门之间移动费用，不改变公司总利润。",
    },
    en: {
      text: `Demo interpretation: this is a demo template with only this table's figures filled in, not a real analysis. ${figuresSentence("en", input)} For a department with a loss, check whether revenue is short or expenses are high. Service departments such as administration usually carry only expenses; once their costs are allocated to the departments they serve, by a driver such as headcount, departmental profits become comparable. “Unassigned” is revenue and expense without a department; the columns plus it add up to the income statement.`,
      principles:
        "Management accounting principles: responsibility accounting and the benefit principle — revenue and costs are gathered by department to assess each responsibility centre; shared costs are allocated by how much each department benefits (the driver), which moves costs between departments without changing the company's total profit.",
    },
  };
}
