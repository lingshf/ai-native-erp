// FAMA-14 (D922): wording of the ratio analysis view. Only `ratio-analysis.tsx` imports this, so it
// stays in the LedgerReports chunk; `ui/ledger-labels.ts` holds only the view's name because it
// reaches the management routes through `ledger-reports/types.ts` (D913).
import type { DupontFactor, RatioKey } from "@erp/core/contracts/financial-ratios";

type RatioWording = Readonly<Record<RatioKey, readonly [name: string, formula: string]>>;
export type RatioGroupKey = "solvency" | "profitability" | "activity";
export interface RatioLabels {
  readonly ratios: RatioWording;
  readonly groups: Readonly<Record<RatioGroupKey, readonly [title: string, principle: string]>>;
  readonly ratio: string;
  readonly numerator: string;
  readonly denominator: string;
  readonly result: string;
  readonly notes: string;
  readonly notApplicable: string;
  readonly dupontTitle: string;
  readonly dupontFormula: string;
  readonly dupontProduct: string;
  readonly dupontNotApplicable: string;
  readonly listSeparator: string;
  readonly postClosing: string;
  readonly switchToAdjusted: string;
  readonly principle: string;
}

const zh: RatioLabels = {
  ratios: {
    currentRatio: ["流动比率", "流动资产 ÷ 流动负债"],
    quickRatio: ["速动比率", "（货币资金 + 应收账款）÷ 流动负债"],
    debtRatio: ["资产负债率", "负债 ÷ 资产"],
    grossMargin: ["毛利率", "（销售收入 − 销售成本）÷ 销售收入"],
    netMargin: ["净利率", "净利润 ÷ 收入"],
    returnOnAssets: ["总资产收益率", "净利润 ÷ 平均资产"],
    returnOnEquity: ["净资产收益率", "净利润 ÷ 平均所有者权益"],
    inventoryTurnover: ["存货周转率", "销售成本 ÷ 平均存货"],
    receivablesTurnover: ["应收账款周转率", "销售收入 ÷ 平均应收账款"],
    assetTurnover: ["总资产周转率", "收入 ÷ 平均资产"],
    equityMultiplier: ["权益乘数", "平均资产 ÷ 平均所有者权益"],
  },
  groups: {
    solvency: ["偿债能力", "流动比率、速动比率衡量短期偿债能力；资产负债率衡量长期偿债能力。"],
    profitability: ["盈利能力", "毛利率看商品本身赚钱的能力；收益率把利润与投入的资产、权益相比。"],
    activity: ["营运能力", "周转率越高，同样的资产带来的收入越多；权益乘数反映负债带来的杠杆。"],
  },
  ratio: "指标",
  numerator: "分子",
  denominator: "分母",
  result: "结果",
  notes:
    "流动负债按全部负债计（教学简化：系统不区分长期负债）；平均余额 = (期初 + 期末) ÷ 2；周转率为月度数，未年化。",
  notApplicable: "不适用：分母不大于 0",
  dupontTitle: "杜邦分析",
  dupontFormula: "净资产收益率 = 净利率 × 总资产周转率 × 权益乘数",
  dupontProduct: "净资产收益率（乘积）",
  dupontNotApplicable: "不适用：以下因子不适用，不计算乘积：",
  listSeparator: "、",
  postClosing: "结账后阶段请改看调整后报表",
  switchToAdjusted: "切换到调整后",
  principle: "会计原理",
};
const en: RatioLabels = {
  ratios: {
    currentRatio: ["Current ratio", "Current assets ÷ current liabilities"],
    quickRatio: ["Quick ratio", "(Cash + receivables) ÷ current liabilities"],
    debtRatio: ["Debt ratio", "Liabilities ÷ assets"],
    grossMargin: ["Gross margin", "(Sales − cost of sales) ÷ sales"],
    netMargin: ["Net margin", "Net income ÷ revenue"],
    returnOnAssets: ["Return on assets", "Net income ÷ average assets"],
    returnOnEquity: ["Return on equity", "Net income ÷ average equity"],
    inventoryTurnover: ["Inventory turnover", "Cost of sales ÷ average inventory"],
    receivablesTurnover: ["Receivables turnover", "Sales ÷ average receivables"],
    assetTurnover: ["Asset turnover", "Revenue ÷ average assets"],
    equityMultiplier: ["Equity multiplier", "Average assets ÷ average equity"],
  },
  groups: {
    solvency: [
      "Solvency",
      "The current and quick ratios measure short-term solvency; the debt ratio long-term solvency.",
    ],
    profitability: [
      "Profitability",
      "Gross margin shows what the goods earn; the returns compare profit with the assets and equity invested.",
    ],
    activity: [
      "Activity",
      "A higher turnover means more revenue from the same assets; the equity multiplier shows the leverage of debt.",
    ],
  },
  ratio: "Ratio",
  numerator: "Numerator",
  denominator: "Denominator",
  result: "Result",
  notes:
    "Current liabilities are all liabilities (a teaching simplification: the chart has no long-term liabilities); average = (opening + closing) ÷ 2; turnovers are monthly, not annualised.",
  notApplicable: "Not applicable: the denominator is not above 0",
  dupontTitle: "DuPont analysis",
  dupontFormula: "Return on equity = net margin × asset turnover × equity multiplier",
  dupontProduct: "Return on equity (product)",
  dupontNotApplicable: "Not applicable: these factors are not applicable, so there is no product:",
  listSeparator: ", ",
  postClosing: "Ratios use the adjusted stage; switch stages to see them",
  switchToAdjusted: "Switch to adjusted",
  principle: "Accounting principle",
};
export const ratioLabels = (language: "zh" | "en"): RatioLabels => (language === "zh" ? zh : en);
export const dupontFactorName = (labels: RatioLabels, factor: DupontFactor) =>
  labels.ratios[factor][0];
