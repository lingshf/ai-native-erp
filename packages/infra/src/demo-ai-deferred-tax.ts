import type { DeferredTaxContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Figures = Extract<DeferredTaxContext["result"], { status: "ok" }>;

/** The chain from taxable income to net profit, quoting the context's strings ("255000.00"). */
function figuresSentence(language: DemoLanguage, figures: Figures) {
  const { taxableIncome, currentTax, deferredTax, incomeTaxExpense, netProfit } = figures;
  return language === "zh"
    ? `应纳税所得额为 ${taxableIncome} 元，当期应交所得税 ${currentTax} 元；递延所得税 ${deferredTax} 元，所得税费用 ${incomeTaxExpense} 元，净利润 ${netProfit} 元。`
    : `The taxable income is ${taxableIncome} and the current tax payable ${currentTax}; the deferred tax is ${deferredTax}, so the income tax expense is ${incomeTaxExpense} and the net profit ${netProfit}. `;
}

/**
 * A zero net deferred tax, from the two totals' movements, which are equal (AUDIT-10, D1159,
 * FA11-3): both 0.00, or the same amount that offsets. Each movement is a total, and items on one
 * side can offset, so neither sentence says that no item moved (D1025).
 */
function zeroEffectSentence(language: DemoLanguage, figures: Figures) {
  const asset = figures.deferredTaxAsset.movement;
  const zh = language === "zh";
  if (asset === "0.00" && figures.deferredTaxLiability.movement === "0.00")
    return zh
      ? "递延所得税资产和负债的期初、期末合计分别相等，递延所得税为零，所得税费用等于当期所得税。"
      : "The deferred tax asset and liability totals are each the same at the start and the end of the period, so the deferred tax is zero and the income tax expense equals the current tax. ";
  return zh
    ? `递延所得税资产与负债本期变动相等（都是 ${asset} 元），相互抵消，递延所得税净额为零，所得税费用等于当期所得税；两者仍分别确认。`
    : `The deferred tax asset and liability moved by the same amount (${asset} each), so they offset, the net deferred tax is zero and the income tax expense equals the current tax; each is still recognised. `;
}

/**
 * Why the expense differs from the tax payable. The benefit branch names no cause beyond the two
 * movements: a liability that reverses can alone give a benefit (AUDIT-05, D1152, FA11-2).
 */
function effectSentence(language: DemoLanguage, figures: Figures) {
  const asset = figures.deferredTaxAsset.movement;
  const liability = figures.deferredTaxLiability.movement;
  const zh = language === "zh";
  if (figures.deferredEffect === "zero") return zeroEffectSentence(language, figures);
  if (figures.deferredEffect === "benefit")
    return zh
      ? `所得税费用小于应交所得税：递延所得税资产本期变动 ${asset} 元，大于递延所得税负债本期变动 ${liability} 元，递延所得税资产增加或负债转回使费用小于应交。`
      : `The expense is less than the tax payable: the deferred tax asset moved by ${asset}, more than the deferred tax liability's ${liability}, as an asset that grows or a liability that reverses reduces the expense. `;
  return zh
    ? `所得税费用大于应交所得税：递延所得税负债本期变动 ${liability} 元，大于递延所得税资产本期变动 ${asset} 元，递延所得税负债增加或资产转回使费用大于应交。`
    : `The expense is more than the tax payable: the deferred tax liability moved by ${liability}, more than the deferred tax asset's ${asset}, as a liability that grows or an asset that reverses adds to the expense. `;
}

/** The rate check: equal to the expense, or the rounding difference and why. */
function reconciliationSentence(language: DemoLanguage, figures: Figures) {
  const { theoreticalExpense, roundingDifference } = figures.reconciliation;
  if (roundingDifference === "0.00")
    return language === "zh"
      ? `按税率计算的理论值 ${theoreticalExpense} 元等于所得税费用：暂时性差异只影响当期与递延的划分，不影响合计。`
      : `The expense equals the theoretical ${theoreticalExpense} at the tax rate: temporary differences only split the total between current and deferred.`;
  return language === "zh"
    ? `各项目余额与当期所得税分别舍入到分，所以与按税率计算的理论值差 ${roundingDifference} 元（理论值 ${theoreticalExpense} 元）。`
    : `Each balance and the current tax are rounded to the cent on their own, so the expense differs from the theoretical ${theoreticalExpense} at the tax rate by ${roundingDifference}.`;
}

/**
 * FAMA-28 (D1025): the demo interpretation of income tax expense and deferred tax, quoting the
 * context's own figures and stating only what they show. A tax loss or an invalid result is
 * refused before the model; here it gets the general text only.
 */
export function demoDeferredTax({ result }: Pick<DeferredTaxContext, "result">): Script {
  const figures = result.status === "ok" ? result : undefined;
  const filled = (language: DemoLanguage) =>
    figures
      ? figuresSentence(language, figures) +
        effectSentence(language, figures) +
        reconciliationSentence(language, figures)
      : "";
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}`,
      principles:
        "会计原理：资产负债表债务法比较资产、负债的账面价值与计税基础。资产账面大于计税基础、负债账面小于计税基础是应纳税暂时性差异，确认递延所得税负债；反之是可抵扣暂时性差异，确认递延所得税资产。不可扣除费用、免税收入是永久性差异，只影响当期所得税，永久性差异不产生递延所得税。所得税费用 = 当期所得税 + 递延所得税；扣除后的净利润是 FA-10 利润分配的起点。",
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}`.trimEnd(),
      principles:
        "Accounting principles: the balance-sheet liability method compares carrying amounts with tax bases. An asset carried above, or a liability below, its tax base is a taxable temporary difference and gives a deferred tax liability; the reverse is a deductible temporary difference and gives a deferred tax asset. Non-deductible expenses and exempt income are permanent differences: they change only the current tax, never the deferred tax. Income tax expense = current tax + deferred tax; the net profit after it is where FA-10's profit appropriation starts.",
    },
  };
}
