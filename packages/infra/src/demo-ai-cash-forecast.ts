import type { CashForecastContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Flows = CashForecastContext["unscheduled"];
type Gap = Extract<CashForecastContext["claims"]["gap"], { kind: "some" }>;
type Outside = "excluded" | "beyond" | "unscheduled";

const outsideKeys: readonly Outside[] = ["excluded", "beyond", "unscheduled"];
/** A formatted amount is zero when it has no non-zero digit ("0.00"). */
const isZero = (amount: string) => !/[1-9]/u.test(amount);

const words = {
  zh: {
    intro: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
    scope:
      "这是按截止日未结应收、应付与现金余额，在当前假设下推算的预测，不是实际余额，也不是现金流量表。",
    opening: (c: CashForecastContext) => {
      const { weeks, arDelay, apDelay, overdue } = c.assumptions;
      const rule = overdue === "firstWeek" ? "计入第 1 周" : "不计入各周";
      return `期初现金 ${c.opening}；假设预测 ${weeks} 周、收款延后 ${arDelay} 天、付款延后 ${apDelay} 天，逾期项目${rule}。`;
    },
    lowest: (week: number, balance: string) => `最低周末余额为第 ${week} 周的 ${balance}。`,
    gap: ({ firstWeek, balance, weeks }: Gap) =>
      `按当前假设，第 ${firstWeek} 周末余额为 ${balance}，低于零；共 ${weeks} 周周末低于零。`,
    noGap: "按当前假设，没有一周周末余额低于零。",
    outside: { excluded: "逾期未计入", beyond: "超出范围", unscheduled: "未排期" },
    flows: (name: string, { inflow, outflow }: Flows) => `${name}流入 ${inflow}、流出 ${outflow}`,
    omitted: (parts: readonly string[]) => `未计入各周的金额：${parts.join("；")}。`,
    principles:
      "会计原理：短期现金预算把预计收付排进各周，用来提前看出现金可能不足的时间；收付时点的假设一变，结论也会变。本页只预测，不记账。",
  },
  en: {
    intro:
      "Demo interpretation: a demo template with these numbers filled in, not a real analysis. ",
    scope:
      "This forecast is worked out from the open receivables and payables and the cash balance at the cut-off under the current assumptions; it is not an actual balance and not a cash flow statement. ",
    opening: (c: CashForecastContext) => {
      const { weeks, arDelay, apDelay, overdue } = c.assumptions;
      const rule = overdue === "firstWeek" ? "go into week 1" : "are left out of the weeks";
      return `Opening cash is ${c.opening}; it assumes ${weeks} weeks, receipts ${arDelay} days late and payments ${apDelay} days late, and overdue items ${rule}. `;
    },
    lowest: (week: number, balance: string) =>
      `The lowest week-end balance is ${balance} in week ${week}. `,
    gap: ({ firstWeek, balance, weeks }: Gap) =>
      `Under the current assumptions week ${firstWeek} ends at ${balance}, below zero; ${weeks} week(s) end below zero. `,
    noGap: "Under the current assumptions no week ends below zero. ",
    outside: {
      excluded: "overdue left out",
      beyond: "beyond the range",
      unscheduled: "unscheduled",
    },
    flows: (name: string, { inflow, outflow }: Flows) => `${name}: in ${inflow}, out ${outflow}`,
    omitted: (parts: readonly string[]) => `Not in the weeks: ${parts.join("; ")}. `,
    principles:
      "Accounting principles: a short-term cash budget places the expected receipts and payments in weeks so a possible shortfall shows early; change the timing assumptions and the conclusion changes. Nothing is posted.",
  },
};

/** The non-zero amounts left out of the weeks, said only when the claims allow it. */
function omittedText(context: CashForecastContext, w: (typeof words)[DemoLanguage]) {
  if (context.claims.omitted === "none") return "";
  const parts = outsideKeys.flatMap((key) => {
    const flows = context[key];
    return isZero(flows.inflow) && isZero(flows.outflow) ? [] : [w.flows(w.outside[key], flows)];
  });
  return parts.length ? w.omitted(parts) : "";
}

function script(context: CashForecastContext, w: (typeof words)[DemoLanguage]) {
  const { gap, lowest } = context.claims;
  const text = [
    w.intro,
    w.scope,
    w.opening(context),
    w.lowest(lowest.week, lowest.balance),
    gap.kind === "some" ? w.gap(gap) : w.noGap,
    omittedText(context, w),
  ];
  return { text: text.join("").trim(), principles: w.principles };
}

/**
 * FG27-A (D1185 ②④): the demo interpretation of a cash forecast in the task's order — what it is,
 * opening and assumptions, lowest balance, gap, omitted amounts — quoting only the context's
 * figures and never listing every week.
 */
export function demoCashForecast(context: CashForecastContext): Script {
  return { zh: script(context, words.zh), en: script(context, words.en) };
}
