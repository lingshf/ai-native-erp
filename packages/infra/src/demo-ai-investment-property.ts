import {
  type InvestmentPropertyContext,
  type InvestmentPropertyEnd,
  type InvestmentPropertyTotals,
  investmentPropertyClaimFigures,
  investmentPropertyClaimText,
  investmentPropertyModeNote,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<InvestmentPropertyContext, "result">;
interface Words {
  readonly basis: string;
  readonly end: (years: number, end: InvestmentPropertyEnd) => string;
  readonly totals: (totals: InvestmentPropertyTotals) => string;
  readonly separator: string;
}

const words: Record<DemoLanguage, Words> = {
  zh: {
    basis:
      "成本模式按成本减残值在使用年限内直线计提折旧；公允价值模式不计提折旧，每年公允价值变动计入当年损益。",
    end: (years, end) =>
      `第 ${years} 年末，成本模式账面价值 ${end.costCarrying} 元，公允价值模式账面价值 ${end.fairValue} 元。`,
    totals: (totals) =>
      `合计：成本模式折旧 ${totals.costDepreciation} 元，公允价值变动 ${totals.fairValueChange} 元，损益差额 ${totals.difference} 元。`,
    separator: "",
  },
  en: {
    basis:
      "Cost model: straight-line depreciation of C − R; fair value model: no depreciation, changes in profit or loss.",
    end: (years, end) =>
      `End of year ${years}: carrying amount ${end.costCarrying} (cost model), ${end.fairValue} (fair value model).`,
    totals: (totals) =>
      `Totals: depreciation ${totals.costDepreciation}, fair value changes ${totals.fairValueChange}, difference ${totals.difference}.`,
    separator: " ",
  },
};

// The task book's teaching paragraph: both measurements, the identity, then ASBE 3's fixed note.
const principles = {
  zh: `会计原理：成本模式下账面价值为成本减累计折旧；公允价值模式下账面价值为年末公允价值。到任一年末，两种模式累计计入损益的差额恰好等于公允价值减成本模式账面价值。${investmentPropertyModeNote("zh")}本页只计算，不记账。`,
  en: `Accounting principles: the cost model carries cost less accumulated depreciation; the fair value model carries the year-end fair value. At any year end the cumulative difference is fair value less cost-model carrying amount. ${investmentPropertyModeNote("en")} Nothing is posted.`,
};

/** The figures and claims in the task book's order: basis, end, totals, then the claims. */
function sentences(language: DemoLanguage, { result }: Context): string {
  const said = words[language];
  const claims = investmentPropertyClaimText(
    language,
    result.claims,
    investmentPropertyClaimFigures(result),
  );
  return [
    said.basis,
    said.end(result.years, result.end),
    said.totals(result.totals),
    claims.cumulative,
    claims.fvLoss,
  ]
    .filter(Boolean)
    .join(said.separator);
}

/**
 * FAMA-54 (D1183 ③): the demo interpretation of FA-27, quoting only the context's own figures.
 * Every claim is the sentence investment-property-claim-text.ts gives for `result.claims`, the
 * same words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoInvestmentProperty(context: Context): Script {
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${sentences("zh", context)}`,
      principles: principles.zh,
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${sentences("en", context)}`,
      principles: principles.en,
    },
  };
}
