import type {
  EnterpriseValuationClaims,
  EnterpriseValuationEquity,
  EnterpriseValuationTerminal,
} from "./enterprise-valuation-claims.ts";

// FAMA-73 (D1299 ⑤, S63 rule 31, D1253 ②): the words for each claim value and the teaching
// paragraph, in Chinese and English. The page, the demo answer and the Copilot instruction take
// their sentences from here, chosen only by `result.claims`, so the three surfaces cannot say
// different things. Every amount is quoted signed, as the page shows it.

export type ClaimLanguage = "zh" | "en";
/** The figures the sentences quote, already formatted for the language. */
export interface EnterpriseValuationClaimFigures {
  /** PVTV. */
  readonly terminalPresentValue: string;
  /** PVF. */
  readonly forecastPresentValue: string;
  /** E. */
  readonly entityValue: string;
  /** ND. */
  readonly netDebt: string;
  /** Q. */
  readonly equityValue: string;
}
type Say = (figures: EnterpriseValuationClaimFigures) => string;
interface Language {
  readonly terminal: Record<EnterpriseValuationTerminal, Say>;
  readonly equity: Record<EnterpriseValuationEquity, Say>;
  readonly teaching: readonly string[];
}

const zh: Language = {
  terminal: {
    dominant: (f) =>
      `终值现值 ${f.terminalPresentValue} 高于预测期现金流量现值合计 ${f.forecastPresentValue}，企业价值主要来自预测期以后。`,
    notDominant: (f) =>
      `终值现值 ${f.terminalPresentValue} 不高于预测期现金流量现值合计 ${f.forecastPresentValue}，企业价值主要不是来自预测期以后。`,
  },
  equity: {
    positive: (f) =>
      `企业实体价值 ${f.entityValue} 减去净债务 ${f.netDebt}，股权价值为 ${f.equityValue}。`,
    nonPositive: (f) =>
      `企业实体价值 ${f.entityValue} 减去净债务 ${f.netDebt}，股权价值为 ${f.equityValue}，不大于零，按本页口径股权没有价值。`,
  },
  teaching: [
    "企业实体价值等于预测期各年实体现金流量和预测期末终值按加权平均资本成本折成的现值之和。",
    "预测期以后现金流量按固定比率永续增长且增长率低于资本成本时，终值等于第 3 年现金流量乘以一加增长率，再除以资本成本与增长率之差。",
    "股权价值等于企业实体价值减去净债务。",
  ],
};

const en: Language = {
  terminal: {
    dominant: (f) =>
      `The terminal value's present value of ${f.terminalPresentValue} is above the ${f.forecastPresentValue} total present value of the forecast years, so most of the value comes after them.`,
    notDominant: (f) =>
      `The terminal value's present value of ${f.terminalPresentValue} is not above the ${f.forecastPresentValue} total present value of the forecast years, so most of the value does not come after them.`,
  },
  equity: {
    positive: (f) =>
      `The entity value of ${f.entityValue} less net debt of ${f.netDebt} gives an equity value of ${f.equityValue}.`,
    nonPositive: (f) =>
      `The entity value of ${f.entityValue} less net debt of ${f.netDebt} gives an equity value of ${f.equityValue}; at zero or below, the equity has no value on this page's basis.`,
  },
  teaching: [
    "Entity value is the present value, at the weighted average cost of capital, of each forecast year's free cash flow plus the terminal value.",
    "When later cash flows grow at a constant rate below the cost of capital, the terminal value is the third year's cash flow times one plus the growth rate, divided by the cost of capital less the growth rate.",
    "Equity value is the entity value less net debt.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const enterpriseValuationTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The shown result the sentences read; amounts as decimal strings. */
export type EnterpriseValuationClaimSource = Omit<EnterpriseValuationClaimFigures, "netDebt">;

/**
 * The figures the sentences quote: the result's amounts and the net debt (a normalised two-place
 * text), each passed through `format` (the page groups digits).
 */
export function enterpriseValuationClaimFigures(
  result: EnterpriseValuationClaimSource,
  netDebt: string,
  format: (value: string) => string = (value) => value,
): EnterpriseValuationClaimFigures {
  return {
    terminalPresentValue: format(result.terminalPresentValue),
    forecastPresentValue: format(result.forecastPresentValue),
    entityValue: format(result.entityValue),
    netDebt: format(netDebt),
    equityValue: format(result.equityValue),
  };
}

/** The claim sentences: where the value comes from, then the equity value. */
export function enterpriseValuationClaimText(
  language: ClaimLanguage,
  claims: EnterpriseValuationClaims,
  figures: EnterpriseValuationClaimFigures,
): readonly string[] {
  const table = words[language];
  return [table.terminal[claims.terminal](figures), table.equity[claims.equity](figures)];
}
