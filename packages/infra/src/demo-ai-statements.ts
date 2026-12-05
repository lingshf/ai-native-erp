import type { StatementsContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoGrouped } from "./demo-ai-trade.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type CashFlowContext = StatementsContext["cashFlow"];
/**
 * The keys the template reads; `cashFlow` or its `indirect` may be missing, and then their
 * sentences are left out.
 */
export type DemoStatementsInput = Pick<StatementsContext, "company" | "profit"> & {
  readonly cashFlow?: Omit<CashFlowContext, "indirect"> &
    Partial<Pick<CashFlowContext, "indirect">>;
  readonly ratios?: StatementsContext["ratios"];
};

type Money = (minor: number) => string;
const classes = ["operating", "investing", "financing"] as const;
const classNames: Record<DemoLanguage, Record<(typeof classes)[number] | "change", string>> = {
  zh: {
    operating: "经营活动现金流量净额",
    investing: "投资活动现金流量净额",
    financing: "筹资活动现金流量净额",
    change: "现金净增加额",
  },
  en: {
    operating: "net cash from operating activities",
    investing: "net cash from investing activities",
    financing: "net cash from financing activities",
    change: "net increase in cash",
  },
};

function profitSentence(language: DemoLanguage, { profit }: DemoStatementsInput, money: Money) {
  const month = money(profit.month);
  if (profit.previousMonth === null)
    return language === "zh" ? `本月利润 ${month}。` : `This month's profit is ${month}.`;
  const previous = money(profit.previousMonth);
  const change = money(profit.month - profit.previousMonth);
  return language === "zh"
    ? `本月利润 ${month}，上月 ${previous}，比上月变动 ${change}。`
    : `This month's profit is ${month} against ${previous} last month, a change of ${change}.`;
}

function cashSentence(language: DemoLanguage, { cashFlow }: DemoStatementsInput, money: Money) {
  if (!cashFlow) return "";
  const nets = classes.map((key) => cashFlow[key].inflow - cashFlow[key].outflow);
  const items = classes.map((key, i) => `${classNames[language][key]} ${money(nets[i] ?? 0)}`);
  items.push(`${classNames[language].change} ${money(nets.reduce((sum, net) => sum + net, 0))}`);
  return language === "zh"
    ? `现金流量表（直接法）：${items.join("；")}。`
    : `Cash flow statement (direct method): ${items.join("; ")}.`;
}

function indirectSentence(language: DemoLanguage, { cashFlow }: DemoStatementsInput, money: Money) {
  const indirect = cashFlow?.indirect;
  if (!indirect) return "";
  const workingCapital = indirect.workingCapital.reduce((total, row) => total + row.change, 0);
  const [income, nonCash, capital, operating, direct] = [
    indirect.netIncome,
    indirect.nonCashAdjustments - indirect.nonOperatingPnl,
    workingCapital,
    indirect.operating,
    indirect.directOperating,
  ].map(money);
  return language === "zh"
    ? `间接法：净利润 ${income}，调整非现金及非经营项目 ${nonCash}、营运资本变动 ${capital}，得经营活动现金流量净额 ${operating}；直接法为 ${direct}。`
    : `Indirect method: net income ${income}, adjusted by ${nonCash} for non-cash and non-operating items and ${capital} for working capital changes, gives net cash from operating activities of ${operating}; the direct method gives ${direct}.`;
}

/** FAMA-14 (D922): the current ratio, return on equity and the DuPont factors, as the context shows them. */
function ratiosSentence(language: DemoLanguage, { ratios }: DemoStatementsInput) {
  if (!ratios) return "";
  const na = language === "zh" ? "不适用" : "not applicable";
  const shown = (ratio: (typeof ratios)["currentRatio"]) =>
    ratio.status === "value" ? ratio.display : na;
  const [current, roe] = [shown(ratios.currentRatio), shown(ratios.returnOnEquity)];
  const { dupont } = ratios;
  if (language === "zh")
    return `财务比率：流动比率 ${current}，净资产收益率 ${roe}；${
      dupont.status === "value"
        ? `杜邦分解为净利率 ${dupont.netMargin} × 总资产周转率 ${dupont.assetTurnover} × 权益乘数 ${dupont.equityMultiplier}。`
        : "杜邦分解有因子不适用。"
    }`;
  return `Ratios: current ratio ${current}, return on equity ${roe}; ${
    dupont.status === "value"
      ? `DuPont: net margin ${dupont.netMargin} × asset turnover ${dupont.assetTurnover} × equity multiplier ${dupont.equityMultiplier}.`
      : "a DuPont factor is not applicable."
  }`;
}

/**
 * FAMA-10 (D892): the demo interpretation of the statements, filled from the context's profit and
 * cash flow classes at the company's decimal places, negatives with a true minus as in `demoVariance`;
 * no sample number is written here.
 */
export function demoStatements(context: DemoStatementsInput): Script {
  const { scale } = context.company;
  const money: Money = (minor) => demoGrouped(BigInt(minor), scale).replace(/^-/u, "\u2212");
  const filled = (language: DemoLanguage) =>
    [
      profitSentence(language, context, money),
      cashSentence(language, context, money),
      indirectSentence(language, context, money),
      ratiosSentence(language, context),
    ]
      .filter(Boolean)
      .join(language === "zh" ? "" : " ");
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把本月报表的数字填进来，不是真实分析。${filled("zh")}利润等于本月收入减费用；资产负债表上，资产等于负债加所有者权益，本月利润会增加权益。`,
      principles:
        "会计原理：权责发生制——收入在赚取时、费用在发生时确认，与收付现金的时间无关；借贷记账法保证每笔凭证借贷相等，所以试算平衡。",
    },
    en: {
      text: `Demo interpretation: this is a demo template with only this month's report figures filled in, not a real analysis. ${filled("en")} Profit is this month's revenue less expenses; on the balance sheet, assets equal liabilities plus equity, and this month's profit adds to equity.`,
      principles:
        "Accounting principles: accrual basis — revenue is recognised when earned and expenses when incurred, whenever cash moves; double entry keeps every journal's debits equal to its credits, so the trial balance agrees.",
    },
  };
}
