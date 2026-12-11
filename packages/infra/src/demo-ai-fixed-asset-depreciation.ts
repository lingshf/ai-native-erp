import type { FixedAssetDepreciationContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Result = FixedAssetDepreciationContext["result"];
type Shown = Pick<FixedAssetDepreciationContext, "inputs" | "result">;

const cents = (amount: string) => BigInt(amount.replace(".", ""));

/** D and every method's year 1, quoted from `firstYear`. */
function totalSentence(language: DemoLanguage, result: Result) {
  const { depreciableAmount: D, firstYear: first } = result;
  return language === "zh"
    ? `应计折旧额 ${D} 元（原值减预计净残值）。第 1 年折旧：直线法 ${first.straightLine} 元，双倍余额递减法 ${first.doubleDeclining} 元，年数总和法 ${first.sumOfYears} 元。`
    : `Depreciable amount ${D} (cost less residual value). Year 1: straight line ${first.straightLine}, double declining ${first.doubleDeclining}, sum of the years' digits ${first.sumOfYears}. `;
}

/**
 * FAMA-40 (D1091): units of production's one algorithm, running totals rounded then subtracted; the
 * rate is quoted as shown only. "Used up" is said only when prior + period units reach the total.
 */
function unitsSentence(language: DemoLanguage, { inputs, result }: Shown) {
  const shown = result.unitsOfProduction;
  if (!shown) return "";
  const { unitRateShown: rate, periodDepreciation: period, accumulated, carryingAmount } = shown;
  const usedUp =
    BigInt(inputs.priorUnits ?? "0") + BigInt(inputs.periodUnits ?? "0") ===
    BigInt(inputs.totalUnits ?? "0");
  if (language === "zh")
    return `选中工作量法：按累计工作量比例取整再相减——截至上期与截至本期的累计折旧各按“应计折旧额 × 累计工作量 / 预计总工作量”取整到分，本期折旧 ${period} 元是两者之差；单位工作量折旧额 ${rate} 元仅显示，不参与计算。截至本期累计折旧 ${accumulated} 元，期末账面净值 ${carryingAmount} 元，剩余可折旧额 ${shown.remainingDepreciable} 元。${usedUp ? "预计总工作量已用尽，累计折旧等于应计折旧额。" : ""}`;
  const done = usedUp
    ? "The total units are used up, so accumulated depreciation equals the depreciable amount. "
    : "";
  return `Units of production is selected: running totals to the prior and to this period, each the depreciable amount × units reached / total units rounded to the cent, are subtracted, giving ${period} this period; the rate per unit ${rate} is shown only, not used. Accumulated ${accumulated}, carrying amount ${carryingAmount}, still to depreciate ${shown.remainingDepreciable}. ${done}`;
}

/** The selected method's own algorithm, worded as the page words it (S55 rule 1). */
function methodSentence(language: DemoLanguage, result: Result) {
  const zh = language === "zh";
  if (result.method === "straightLine")
    return zh
      ? "选中直线法：按累计取整，各年可能差 0.01 元。"
      : "Straight line is selected: the running total is rounded, so years may differ by 0.01. ";
  if (result.method === "sumOfYears")
    return zh
      ? "选中年数总和法：分母 n(n+1)/2 不变，分子为尚可使用年数，按累计取整，显示金额可能受舍入影响。"
      : "Sum of the years' digits is selected: the remaining years over n(n+1)/2, running totals rounded, so shown amounts may reflect rounding. ";
  // AUDIT-06 (D1154) FA20-1: with a life of 2 years or less no year is charged at 2 / life.
  if (result.switchYear === 1)
    return zh
      ? "选中双倍余额递减法：年限不超过 2 年，没有按期初账面净值 × 2 / 年限计提的年份，各年平均摊销原值减净残值。"
      : "Double declining is selected: with a life of 2 years or less no year is charged at 2 / life; the years share the cost less the residual value evenly. ";
  const opening = zh
    ? "选中双倍余额递减法：前几年按期初账面净值 × 2 / 年限计提，不扣净残值。"
    : "Double declining is selected: early years charge the opening carrying amount × 2 / life without deducting the residual value. ";
  // FA20-3: once the cap is reached nothing is left for the last years to share.
  const capped = result.cappedYear;
  if (capped !== null)
    return zh
      ? `${opening}第 ${capped} 年取到上限（账面净值降到净残值），之后折旧为 0。`
      : `${opening}Year ${capped} reaches the cap (the carrying amount is down to the residual value), and later years are 0. `;
  return zh
    ? `${opening}从第 ${result.switchYear} 年起，剩余至多两年平均摊销期初账面净值减净残值。`
    : `${opening}From year ${result.switchYear} the remaining at most two years share the opening amount less the residual value evenly. `;
}

/** Equal years only when `equalYears` says so; otherwise the excerpt's last year, and its jump. */
function yearsSentence(language: DemoLanguage, result: Result) {
  const zh = language === "zh";
  if (result.method === "unitsOfProduction") return "";
  const first = result.firstYear[result.method];
  // FA20-2: a single year is not compared with anything.
  if (result.equalYears && result.scheduleRows === 1)
    return zh ? `只有 1 年，折旧 ${first} 元。` : `There is one year, at ${first}. `;
  if (result.equalYears)
    return zh
      ? `${result.scheduleRows} 年中每年折旧相等，均为 ${first} 元。`
      : `All ${result.scheduleRows} years are equal at ${first}. `;
  const last = result.scheduleExcerpt.at(-1);
  if (!last || last.year === 1) return "";
  const jumps = result.method === "doubleDeclining" && cents(last.depreciation) > cents(first);
  if (zh)
    return `第 ${last.year} 年（末年）折旧 ${last.depreciation} 元${jumps ? `，高于第 1 年的 ${first} 元：年限长时转换前计提不足，最后两年平分剩余额，末年跳升` : ""}。`;
  const jump = jumps
    ? `, above year 1's ${first}: with a long life the charge before the switch falls short, so the last two years jump`
    : "";
  return `Year ${last.year}, the last, is ${last.depreciation}${jump}. `;
}

/** The entry of year 1 (of the period with units of production), or why there is none. */
function entrySentence(language: DemoLanguage, result: Result) {
  const amount = result.entry?.[0]?.amount;
  const byUnits = result.method === "unitsOfProduction";
  if (language === "zh") {
    const when = byUnits ? "本期" : "第 1 年";
    return amount
      ? `${when}分录：借 管理费用 ${amount} 元，贷 累计折旧 ${amount} 元。`
      : `${when}折旧为 0，所以${byUnits ? "本期不做分录" : "没有首年分录"}。`;
  }
  if (!amount)
    return byUnits
      ? "This period's depreciation is 0, so there is no entry this period."
      : "Year 1 depreciation is 0, so there is no first-year entry.";
  const when = byUnits ? "This period's" : "Year 1";
  return `${when} entry: debit administrative expenses ${amount}, credit accumulated depreciation ${amount}.`;
}

/** FAMA-40 (D1091): units of production's own principle replaces the yearly methods' one. */
const unitsPrinciples = {
  zh: "会计原理：工作量法按实际工作量分摊原值减预计净残值；累计折旧按累计工作量比例取整到分再相减，所以工作量相同的两期，折旧可能相差 0.01 元。本页只计算，不记账。",
  en: "Accounting principles: units of production spreads cost less residual value by the units used; running totals are rounded to the cent and subtracted, so periods with the same units may differ by 0.01. Nothing is posted.",
};

const principles = {
  zh: "会计原理：三种方法的折旧总额都等于原值减预计净残值，只是各年分法不同。直线法按累计取整；年数总和法权数逐年递减，显示金额受按分取整影响，不一定逐年递减；双倍余额递减法前几年不扣净残值，可能取到上限后为 0，剩余至多两年平分剩余额；若转换时仍有待摊余额，末两年可能较转换前跳升。本页只计算，不记账。",
  en: "Accounting principles: all three methods depreciate cost less residual value; only the split by year differs. Straight line rounds the running total; the sum of the years' digits weighs the remaining years, but rounded shown amounts need not fall; double declining ignores the residual value at first, may reach it and then charge 0, and splits the rest over at most two final years; if some remains at the switch, those years can jump. Nothing is posted.",
};

/**
 * FAMA-38 (D1086): the demo interpretation of fixed asset depreciation, quoting only the context's
 * own figures; rows beyond the excerpt are never described.
 */
export function demoFixedAssetDepreciation({ inputs, result }: Shown): Script {
  const byUnits = result.method === "unitsOfProduction";
  const filled = (language: DemoLanguage) =>
    totalSentence(language, result) +
    (byUnits ? unitsSentence(language, { inputs, result }) : methodSentence(language, result)) +
    yearsSentence(language, result) +
    entrySentence(language, result);
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}`,
      principles: (byUnits ? unitsPrinciples : principles).zh,
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}`,
      principles: (byUnits ? unitsPrinciples : principles).en,
    },
  };
}
