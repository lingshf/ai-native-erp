import type { CapitalBudgetContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Result = CapitalBudgetContext["result"];
type Figures = Extract<Result, { status: "result" }>;
type IrrReason = Extract<Figures["irr"], { status: "notApplicable" }>["reason"];

const irrReasons: Record<DemoLanguage, Record<IrrReason, string>> = {
  zh: {
    noSignChange: "现金流量没有由负转正，内含报酬率不适用",
    multipleSignChanges: "现金流量多次变号，内含报酬率可能不唯一",
    outOfRange: "内含报酬率超出 −99%～1,000%",
  },
  en: {
    noSignChange: "the cash flows never turn from negative to positive, so there is no IRR",
    multipleSignChanges: "the cash flows change sign more than once, so the IRR may not be unique",
    outOfRange: "the IRR lies outside −99% to 1,000%",
  },
};

function paybackText(language: DemoLanguage, years: string | null): string {
  if (years === null)
    return language === "zh" ? "期内未回收" : "not recovered within the years given";
  return language === "zh" ? `${years} 年` : `${years} years`;
}

function irrText(language: DemoLanguage, irr: Figures["irr"]): string {
  if (irr.status === "notApplicable") return irrReasons[language][irr.reason];
  return `${language === "zh" ? "内含报酬率" : "internal rate of return"} ${demoAmount(irr.rate)}%`;
}

function figuresSentence(language: DemoLanguage, rate: string, figures: Figures): string {
  const npv = demoAmount(figures.npv);
  const payback = paybackText(language, figures.payback);
  const discounted = paybackText(language, figures.discountedPayback);
  const irr = irrText(language, figures.irr);
  if (language === "zh")
    return `按折现率 ${rate}%，净现值 ${npv} 元，现值指数 ${figures.profitabilityIndex}，静态回收期 ${payback}，折现回收期 ${discounted}，${irr}。`;
  return `At a discount rate of ${rate}%, the net present value is ${npv} yuan, the profitability index ${figures.profitabilityIndex}, the payback period ${payback}, the discounted payback ${discounted}; ${irr}. `;
}

/**
 * FAMA-13 (D904): the demo interpretation of a capital budget, quoting the context's own figures;
 * an invalid result has no figures, so only the general explanation is given.
 */
export function demoCapitalBudget({
  inputs,
  result,
}: Pick<CapitalBudgetContext, "inputs" | "result">): Script {
  const filled = (language: DemoLanguage) =>
    result.status === "result" ? figuresSentence(language, inputs.discountRate, result) : "";
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}净现值大于 0 说明项目的报酬高于折现率，内含报酬率就是使净现值为 0 的折现率；回收期只看多久收回投资，不考虑之后的现金流量，适合作为风险的辅助指标。`,
      principles:
        "管理会计原理：货币时间价值——不同年份的现金流量要按折现率折算到同一时点才能相加和比较，净现值法据此判断投资是否增加企业价值。",
    },
    en: {
      text: `Demo interpretation: this is a demo template with only these numbers filled in, not a real analysis. ${filled("en")}A positive net present value means the project earns more than the discount rate, and the internal rate of return is the rate at which the net present value is zero; the payback period only shows how soon the investment comes back and ignores later cash flows, so it is a supporting measure of risk.`,
      principles:
        "Management accounting principles: the time value of money — cash flows of different years are discounted to one point in time before they are added or compared, which is how the net present value tells whether an investment adds value.",
    },
  };
}
