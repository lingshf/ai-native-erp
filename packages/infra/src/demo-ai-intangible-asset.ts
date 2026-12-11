import type { IntangibleAssetContext } from "@erp/core/application";
import { intangibleAssetClaims } from "@erp/core/contracts/intangible-asset";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Result = IntangibleAssetContext["result"];
type Impairment = NonNullable<Result["impairment"]>;

/** Two-decimal amounts compared exactly, as cents. */
const cents = (amount: string) => BigInt(amount.replace(".", ""));

/** Whether an asset is formed: only when something is capitalised (claims 2 and 3). */
function assetSentence(language: DemoLanguage, result: Result) {
  const zh = language === "zh";
  if (!intangibleAssetClaims(result).assetRecognised)
    return zh ? "没有形成无形资产。" : "No intangible asset is formed. ";
  const { capitalised: c, startMonth: m, lifeYears: n } = result;
  return zh
    ? `形成无形资产 ${c} 元，从第 1 年 ${m} 月开始摊销，${n} 年直线摊销、残值为零；无形资产当月开始摊销，不同于固定资产的次月开始折旧。`
    : `An intangible asset of ${c} is formed and amortised from month ${m} of year 1, straight-line over ${n} years with no residual value; it starts in the month it is ready, unlike fixed assets, depreciated from the following month. `;
}

/**
 * A loss's effect: the recoverable amount re-spread over the months left, quoting year y + 1's
 * exact amount only (later years can differ by part-years and rounding); none when written off.
 */
function afterLoss(language: DemoLanguage, result: Result, { year, recoverable }: Impairment) {
  const zh = language === "zh";
  if (cents(recoverable) === 0n)
    return zh ? "剩余年份不再摊销。" : "Later years are not amortised. ";
  const later = result.years.slice(year);
  const months = later.reduce((sum, row) => sum + row.months, 0);
  const next = later[0]?.amortisation ?? "0.00";
  return zh
    ? `减值后从第 ${year + 1} 年起，按可收回金额 ${recoverable} 元在剩余 ${months} 个月重新摊销；第 ${year + 1} 年摊销 ${next} 元。`
    : `From year ${year + 1} the recoverable amount ${recoverable} is amortised again over the remaining ${months} months; year ${year + 1}'s amortisation is ${next}. `;
}

/** A test without a loss: above the carrying amount is no write-up, equal is no impairment. */
function noLossSentence(language: DemoLanguage, test: Impairment) {
  const { year, recoverable, carryingBefore } = test;
  const equal = cents(recoverable) === cents(carryingBefore);
  if (language === "zh")
    return equal
      ? `第 ${year} 年年末可收回金额 ${recoverable} 元等于账面价值 ${carryingBefore} 元，不减值。`
      : `第 ${year} 年年末可收回金额 ${recoverable} 元高于账面价值 ${carryingBefore} 元，不调整。`;
  return equal
    ? `At the end of year ${year} the recoverable amount ${recoverable} equals the carrying amount ${carryingBefore}: no impairment. `
    : `At the end of year ${year} the recoverable amount ${recoverable} is above the carrying amount ${carryingBefore}: no adjustment. `;
}

/** Whether the test finds a loss (claims 4–7); nothing is said when it is not ticked. */
function impairmentSentence(language: DemoLanguage, result: Result) {
  const test = result.impairment;
  if (!test) return "";
  if (!intangibleAssetClaims(result).impaired) return noLossSentence(language, test);
  const { year, recoverable, carryingBefore, loss } = test;
  const lossText =
    language === "zh"
      ? `第 ${year} 年年末发生减值 ${loss} 元，账面价值由 ${carryingBefore} 元减至 ${recoverable} 元。`
      : `An impairment of ${loss} arises at the end of year ${year}, writing ${carryingBefore} down to ${recoverable}. `;
  return lossText + afterLoss(language, result, test);
}

/** The spending expensed, always (claim 1), and year 1's expense with what it includes. */
function expenseSentence(language: DemoLanguage, result: Result) {
  const zh = language === "zh";
  const { research, development, total } = result.expensed;
  const expensed = zh
    ? `研究阶段支出 ${research} 元与开发阶段不符合条件的支出 ${development} 元全部计入当期损益，合计 ${total} 元。`
    : `Research spending ${research} and development spending that does not qualify, ${development}, are all expensed: ${total}. `;
  const first = result.years[0]?.amortisation ?? "0.00";
  const included = !intangibleAssetClaims(result).assetRecognised
    ? ""
    : zh
      ? `（含第 1 年摊销 ${first} 元）`
      : ` (with year 1's amortisation ${first})`;
  return zh
    ? `${expensed}第 1 年计入损益合计 ${result.firstYearExpense} 元${included}。`
    : `${expensed}Year 1's expense is ${result.firstYearExpense}${included}.`;
}

const principles = {
  zh: "会计原理：研究阶段支出全部计入当期损益；开发阶段支出只有符合条件的部分确认为无形资产，其余计入当期损益。无形资产自达到预定用途的当月起按直线法摊销，残值为零，各年按月数用最大余额法分摊；年末可收回金额低于账面价值时计提减值，剩余月份按可收回金额重新分摊，已确认的减值不转回。本页只计算，不记账。",
  en: "Accounting principles: research spending is expensed; only development spending meeting the conditions becomes an intangible asset. It is amortised straight-line from the month it is ready, no residual value, years split by months with largest remainders. A recoverable amount below the carrying amount is an impairment, re-spread over the months left and never reversed. Nothing is posted.",
};

/**
 * FAMA-43 (D1129): the demo interpretation of FA-22, quoting only the context's own figures. It
 * first says whether an asset is formed and whether it is impaired, then their effects, each on
 * its own condition (S59 rule 19).
 */
export function demoIntangibleAsset({ result }: Pick<IntangibleAssetContext, "result">): Script {
  const filled = (language: DemoLanguage) =>
    assetSentence(language, result) +
    impairmentSentence(language, result) +
    expenseSentence(language, result);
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
