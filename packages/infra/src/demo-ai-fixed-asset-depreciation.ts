import type { FixedAssetDepreciationContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Result = FixedAssetDepreciationContext["result"];

const cents = (amount: string) => BigInt(amount.replace(".", ""));

/** D and every method's year 1, quoted from `firstYear`. */
function totalSentence(language: DemoLanguage, result: Result) {
  const { depreciableAmount: D, firstYear: first } = result;
  return language === "zh"
    ? `应计折旧额 ${D} 元（原值减预计净残值）。第 1 年折旧：直线法 ${first.straightLine} 元，双倍余额递减法 ${first.doubleDeclining} 元，年数总和法 ${first.sumOfYears} 元。`
    : `Depreciable amount ${D} (cost less residual value). Year 1: straight line ${first.straightLine}, double declining ${first.doubleDeclining}, sum of the years' digits ${first.sumOfYears}. `;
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
  const capped = result.cappedYear;
  const cap =
    capped === null
      ? ""
      : zh
        ? `第 ${capped} 年取到上限（账面净值降到净残值），之后折旧为 0。`
        : `Year ${capped} reaches the cap (the carrying amount is down to the residual value), and later years are 0. `;
  return zh
    ? `选中双倍余额递减法：前几年按期初账面净值 × 2 / 年限计提，不扣净残值。${cap}从第 ${result.switchYear} 年起，剩余至多两年平均摊销期初账面净值减净残值。`
    : `Double declining is selected: early years charge the opening carrying amount × 2 / life without deducting the residual value. ${cap}From year ${result.switchYear} the remaining at most two years share the opening amount less the residual value evenly. `;
}

/** Equal years only when `equalYears` says so; otherwise the excerpt's last year, and its jump. */
function yearsSentence(language: DemoLanguage, result: Result) {
  const zh = language === "zh";
  const first = result.firstYear[result.method];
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

/** Year 1's entry, or why there is none. */
function entrySentence(language: DemoLanguage, result: Result) {
  const amount = result.entry?.[0]?.amount;
  if (language === "zh")
    return amount
      ? `第 1 年分录：借 管理费用 ${amount} 元，贷 累计折旧 ${amount} 元。`
      : "第 1 年折旧为 0，所以没有首年分录。";
  return amount
    ? `Year 1 entry: debit administrative expenses ${amount}, credit accumulated depreciation ${amount}.`
    : "Year 1 depreciation is 0, so there is no first-year entry.";
}

const principles = {
  zh: "会计原理：三种方法的折旧总额都等于原值减预计净残值，只是各年分法不同。直线法按累计取整；年数总和法权数逐年递减，显示金额受按分取整影响，不一定逐年递减；双倍余额递减法前几年不扣净残值，可能取到上限后为 0，剩余至多两年平分剩余额；若转换时仍有待摊余额，末两年可能较转换前跳升。本页只计算，不记账。",
  en: "Accounting principles: all three methods depreciate cost less residual value; only the split by year differs. Straight line rounds the running total; the sum of the years' digits weighs the remaining years, but rounded shown amounts need not fall; double declining ignores the residual value at first, may reach it and then charge 0, and splits the rest over at most two final years; if some remains at the switch, those years can jump. Nothing is posted.",
};

/**
 * FAMA-38 (D1086): the demo interpretation of fixed asset depreciation, quoting only the context's
 * own figures; rows beyond the excerpt are never described.
 */
export function demoFixedAssetDepreciation({
  result,
}: Pick<FixedAssetDepreciationContext, "result">): Script {
  const filled = (language: DemoLanguage) =>
    totalSentence(language, result) +
    methodSentence(language, result) +
    yearsSentence(language, result) +
    entrySentence(language, result);
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}`,
      principles: principles.zh,
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}`,
      principles: principles.en,
    },
  };
}
