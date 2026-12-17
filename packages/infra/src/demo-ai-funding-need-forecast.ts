import {
  type FundingNeedForecastContext,
  type FundingNeedForecastContextResult,
  fundingNeedForecastClaimFigures,
  fundingNeedForecastClaimText,
  fundingNeedForecastFieldText,
  fundingNeedForecastTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<FundingNeedForecastContext, "input" | "result">;
type Input = FundingNeedForecastContext["input"];

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

/** A typed number (field rules passed) normalised to the cent and grouped. */
const typed = (text: string) => demoAmount(fundingNeedForecastFieldText(text));

interface Words {
  /** Step 1: the seven inputs. */
  readonly facts: (i: Input) => string;
  /** Step 3: the signed changes in operating assets and liabilities, which no claim quotes. */
  readonly changes: (r: FundingNeedForecastContextResult) => string;
  readonly separator: string;
}

/** Steps 1 and 3 of the answer (D1278 回答顺序); each amount appears once. */
const words: Record<DemoLanguage, Words> = {
  zh: {
    facts: (i) =>
      `基期销售收入 ${typed(i.baseSales)}，预计销售收入 ${typed(i.forecastSales)}；经营资产 ${typed(i.operatingAssets)}，经营负债 ${typed(i.operatingLiabilities)}；预计销售净利率 ${typed(i.netProfitMargin)}%，股利支付率 ${typed(i.payoutRatio)}%，可动用的金融资产 ${typed(i.financialAssets)}。`,
    changes: (r) =>
      `经营资产变动 ${demoAmount(r.operatingAssetIncrease)}，经营负债变动 ${demoAmount(r.operatingLiabilityIncrease)}。`,
    separator: "",
  },
  en: {
    facts: (i) =>
      `Base sales ${typed(i.baseSales)}, forecast sales ${typed(i.forecastSales)}; operating assets ${typed(i.operatingAssets)}, spontaneous liabilities ${typed(i.operatingLiabilities)}; net profit margin ${typed(i.netProfitMargin)}%, payout ratio ${typed(i.payoutRatio)}%, available financial assets ${typed(i.financialAssets)}.`,
    changes: (r) =>
      `Operating assets change by ${demoAmount(r.operatingAssetIncrease)}, spontaneous liabilities by ${demoAmount(r.operatingLiabilityIncrease)}.`,
    separator: " ",
  },
};

// Step 4: the teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `管理会计原理：${fundingNeedForecastTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Management accounting principles: ${fundingNeedForecastTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the claims, then the operating changes. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  const say = words[language];
  const financialAssets = fundingNeedForecastFieldText(input.financialAssets);
  const figures = fundingNeedForecastClaimFigures(result, financialAssets, demoAmount);
  const claims = fundingNeedForecastClaimText(language, result.claims, figures);
  return [say.facts(input), ...claims, say.changes(result)].join(say.separator);
}

/**
 * FAMA-70 (D1278): the demo interpretation of MA-29, quoting only the context's own figures.
 * The claims are the sentences funding-need-forecast-claim-text.ts gives for `result.claims`,
 * the same words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoFundingNeedForecast(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
