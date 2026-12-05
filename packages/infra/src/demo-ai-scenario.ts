import type { ScenarioContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoGrouped } from "./demo-ai-trade.ts";

type Unit = "money" | "percent" | "units" | "times" | "years";
type Label = readonly [zh: string, en: string, unit?: Unit];
type Script = Record<DemoLanguage, { text: string; principles: string }>;

/** Each `figures` key of the seven samples (FAMA-09, D880); money unless a unit is given. */
const labels: Readonly<Record<string, Label>> = {
  unadjustedTrial: ["未调整试算借贷合计", "unadjusted trial total"],
  adjustedTrial: ["调整后试算借贷合计", "adjusted trial total"],
  postClosingTrial: ["结账后试算借贷合计", "post-closing trial total"],
  revenue: ["收入", "revenue"],
  expense: ["费用", "expenses"],
  profit: ["利润", "profit"],
  assets: ["资产", "assets"],
  liabilities: ["负债", "liabilities"],
  equity: ["所有者权益", "equity"],
  netSales: ["销售净额", "net sales"],
  costOfSales: ["销售成本", "cost of sales"],
  grossProfit: ["毛利", "gross profit"],
  inventory: ["期末存货", "closing inventory"],
  vatPayable: ["应交增值税", "VAT payable"],
  bank: ["银行存款", "bank"],
  receivable: ["应收余额", "receivable outstanding"],
  operating: ["经营活动现金流量净额", "net cash from operating activities"],
  investing: ["投资活动现金流量净额", "net cash from investing activities"],
  financing: ["筹资活动现金流量净额", "net cash from financing activities"],
  cashChange: ["现金净增加额", "net increase in cash"],
  unitContribution: ["单位边际贡献", "unit contribution"],
  contributionRatio: ["边际贡献率", "contribution margin ratio", "percent"],
  breakEvenVolume: ["保本销量", "break-even volume", "units"],
  breakEvenSales: ["保本销售额", "break-even sales"],
  marginOfSafetyRatio: ["安全边际率", "margin of safety ratio", "percent"],
  operatingLeverage: ["经营杠杆系数", "degree of operating leverage", "times"],
  standardCost: ["标准成本", "standard cost"],
  actualCost: ["实际成本", "actual cost"],
  materialsPrice: ["材料价格差异", "materials price variance"],
  materialsQuantity: ["材料数量差异", "materials quantity variance"],
  labourRate: ["人工工资率差异", "labour rate variance"],
  labourEfficiency: ["人工效率差异", "labour efficiency variance"],
  allocatedCost: ["待分摊的行政部费用", "administration cost to allocate"],
  salesProfitBefore: ["分摊前销售部利润", "sales department profit before allocation"],
  designProfitBefore: ["分摊前设计部利润", "design department profit before allocation"],
  salesProfitAfter: ["分摊后销售部利润", "sales department profit after allocation"],
  designProfitAfter: ["分摊后设计部利润", "design department profit after allocation"],
  totalProfit: ["公司总利润", "company profit"],
  revenueVariance: ["收入预算差异", "revenue budget variance"],
  expenseVariance: ["费用预算差异", "expense budget variance"],
  budgetProfit: ["预算利润", "budgeted profit"],
  actualProfit: ["实际利润", "actual profit"],
  profitVariance: ["利润预算差异", "profit budget variance"],
  netIncome: ["净利润", "net income"],
  nonCashAdjustments: ["加回的非现金投资 / 筹资项目", "non-cash investing / financing add-back"],
  directOperating: ["直接法经营活动现金流量净额", "direct-method net operating cash flow"],
  difference: ["间接法与直接法差额", "indirect less direct difference"],
  staticProfit: ["静态预算利润", "static budget profit"],
  flexibleBudgetVariance: ["利润的弹性预算差异", "flexible budget variance in profit"],
  salesVolumeVariance: ["利润的销量差异", "sales volume variance in profit"],
  overheadVariance: ["制造费用差异合计", "total overhead variance"],
  variableSpending: ["变动制造费用耗费差异", "variable overhead spending variance"],
  variableEfficiency: ["变动制造费用效率差异", "variable overhead efficiency variance"],
  fixedSpending: ["固定制造费用耗费差异", "fixed overhead spending variance"],
  fixedVolume: ["固定制造费用产量差异", "fixed overhead volume variance"],
  presentValueTotal: ["现值合计", "total present value"],
  npv: ["净现值", "net present value"],
  profitabilityIndex: ["现值指数", "profitability index", "times"],
  payback: ["静态回收期", "payback period", "years"],
  discountedPayback: ["折现回收期", "discounted payback period", "years"],
  irr: ["内含报酬率", "internal rate of return", "percent"],
  setupRate: ["生产准备分配率（元 / 次）", "setup rate (yuan a setup)"],
  inspectionRate: ["质量检验分配率（元 / 次）", "inspection rate (yuan an inspection)"],
  machineRate: ["机器运行分配率（元 / 小时）", "machine rate (yuan an hour)"],
  traditionalRate: ["传统法全厂分配率（元 / 工时）", "plant-wide rate (yuan a labor hour)"],
  productAAbcUnitCost: ["A 作业成本法单位成本", "A's activity-based unit cost"],
  productATraditionalUnitCost: ["A 传统法单位成本", "A's traditional unit cost"],
  productADifference: ["A 单位成本差额", "A's unit cost difference"],
  productBAbcUnitCost: ["B 作业成本法单位成本", "B's activity-based unit cost"],
  productBTraditionalUnitCost: ["B 传统法单位成本", "B's traditional unit cost"],
  productBDifference: ["B 单位成本差额", "B's unit cost difference"],
};
const units: Record<DemoLanguage, Record<Unit, string>> = {
  zh: { money: " 元", percent: "%", units: " 件", times: " 倍", years: " 年" },
  en: { money: " yuan", percent: "%", units: " units", times: "×", years: " years" },
};
/** A sample's own subject, the opening of its explanation. */
const subjects: Readonly<Record<string, Record<DemoLanguage, string>>> = {
  "FA-1": { zh: "服务企业一个月的完整会计循环", en: "a service business's full accounting cycle" },
  "FA-2": {
    zh: "商品流通企业的购销、退货与收付款",
    en: "a merchandiser's trade, returns and settlement",
  },
  "FA-3": { zh: "直接法现金流量表", en: "the direct-method cash flow statement" },
  "MA-1": { zh: "本量利分析", en: "cost-volume-profit analysis" },
  "MA-2": { zh: "标准成本差异", en: "standard cost variances" },
  "MA-3": { zh: "部门损益与费用分摊", en: "departmental P&L and cost allocation" },
  "MA-4": { zh: "预算与实际对比", en: "budget against actual" },
  "FA-4": { zh: "间接法现金流量表", en: "the indirect-method cash flow statement" },
  "MA-5": { zh: "弹性预算与制造费用差异", en: "flexible budget and overhead variances" },
  "MA-6": { zh: "资本预算", en: "capital budgeting" },
  "MA-7": { zh: "作业成本法", en: "activity-based costing" },
};

/** A decimal string grouped by thousands at its own scale: "-1050.00" → "-1,050.00". */
function grouped(value: string): string {
  if (!/^-?\d+(?:\.\d+)?$/u.test(value)) return value;
  return demoGrouped(BigInt(value.replace(".", "")), value.split(".")[1]?.length ?? 0);
}

/** "毛利 1,120.00 元" — one figure, its label from the key before any ":" suffix. */
function figure(language: DemoLanguage, key: string, value: string): string {
  const [base = key, step] = key.split(":");
  const [zh, en, unit = "money"] = labels[base] ?? [base, base];
  const name = language === "zh" ? zh : en;
  const suffix = step ? (language === "zh" ? `（第 ${step} 步）` : ` (step ${step})`) : "";
  return `${name}${suffix} ${grouped(value)}${units[language][unit]}`;
}

/**
 * FAMA-09 (D880): the demo explanation of any teaching sample, built from the context's
 * `figures` only — every hand-calculated number is quoted with its unit, none is written here.
 */
export function demoScenarioAnswer(context: ScenarioContext): Script {
  const list = (language: DemoLanguage) =>
    context.figures
      .map(({ key, value }) => figure(language, key, value))
      .join(language === "zh" ? "；" : "; ");
  const subject = subjects[context.sample] ?? { zh: context.sample, en: context.sample };
  return {
    zh: {
      text: `演示讲解：这是演示模式的固定文字，只把样例 ${context.sample}（${subject.zh}）的手算数字填进来，不是真实分析。${list("zh")}。把这些数字与页面上的结果逐项对比：相等说明系统按教材的方法算出了同样的结果；不等说明数据被改过，演示 AI 不知道是哪处改动造成的。`,
      principles:
        "会计原理：权责发生制与配比原则——收入在赚取时确认，费用与它帮助赚取的收入在同一期间确认；管理会计把同样的数字按成本性态、责任部门与预算重新组织，用来决策和考核。",
    },
    en: {
      text: `Demo explanation: this is fixed demo text with only sample ${context.sample}'s (${subject.en}) hand-calculated figures filled in, not a real analysis. ${list("en")}. Compare each with the result on the page: equal figures mean the system reached the textbook's result by the textbook's method; different figures mean the data was changed, and the demo AI does not know which change caused it.`,
      principles:
        "Accounting principles: accrual and matching — revenue is recognised when earned and expenses in the period of the revenue they helped earn; management accounting regroups the same numbers by cost behaviour, responsibility and budget for decisions and assessment.",
    },
  };
}
