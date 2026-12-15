import type { EconomicValueAddedInput } from "./economic-value-added.ts";
import type { EconomicValueAddedFigures } from "./economic-value-added-calc.ts";
import type { EconomicValueAddedClaims } from "./economic-value-added-claims.ts";
import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-57 (D1213 ③, S63 rule 31): the words for each claim value, the two combination sentences,
// the ROIC line and the fixed note, in Chinese and English. The page, the demo answer and the
// Copilot instruction all take their sentences from here, chosen only by `result.claims`, so the
// three surfaces cannot say different things. No sentence compares the shown ROIC with the rate.

export type ClaimLanguage = "zh" | "en";
/** The figures a claim may quote, already formatted for the language. */
export interface EconomicValueAddedClaimFigures {
  readonly adjustment: string;
  readonly nopat: string;
  readonly charge: string;
  readonly eva: string;
  readonly netProfit: string;
  readonly roic: string | null;
}
type Claims = EconomicValueAddedClaims;
type Figures = EconomicValueAddedClaimFigures;
type Say = (figures: Figures) => string;
interface Language {
  readonly value: Record<Claims["value"], Say>;
  readonly profit: Record<Claims["profit"], Say>;
  /** Only for profitable + destroyed. */
  readonly profitWithoutValue: string;
  /** Only for notProfitable + created. */
  readonly valueWithoutProfit: Say;
  readonly roic: (roic: string | null) => string;
  readonly principle: string;
}

const zh: Language = {
  value: {
    created: (f) =>
      `经济增加值为 ${f.eva}：税后净营业利润 ${f.nopat} 超过资本成本 ${f.charge}，创造了价值。`,
    breakEven: (f) =>
      `经济增加值为 ${f.eva}：税后净营业利润 ${f.nopat} 恰好等于资本成本 ${f.charge}，既没有创造也没有损失价值。`,
    destroyed: (f) =>
      `经济增加值为 ${f.eva}：税后净营业利润 ${f.nopat} 不足以覆盖资本成本 ${f.charge}，损失了价值。`,
  },
  profit: {
    profitable: (f) => `净利润 ${f.netProfit} 为正。`,
    notProfitable: (f) => `净利润 ${f.netProfit} 不为正。`,
  },
  profitWithoutValue:
    "有会计利润但没有创造价值：会计利润只扣除了债务的利息，没有扣除股权资本的成本。",
  valueWithoutProfit: (f) =>
    `净利润不为正，但加回利息与研究开发费用调整项（税后 ${f.adjustment}）后，税后净营业利润超过资本成本。`,
  roic: (roic) =>
    roic === null ? "投入资本回报率超出显示范围，不显示。" : `投入资本回报率 ${roic}%，只作对照。`,
  principle:
    "本页按简化口径：资本成本已包含债务资本的成本，所以利息按税后加回；研究开发费用按投资对待，也按税后加回；在建工程尚未形成生产能力，不计入调整后资本。会计利润只扣除了债务的利息，没有扣除股权资本的成本。按未舍入的值，EVA = (ROIC − 资本成本率) × 调整后资本；显示值不一定满足这个等式，价值是否创造只看 EVA 的符号。其他会计调整不在本页。",
};

const en: Language = {
  value: {
    created: (f) =>
      `Economic value added is ${f.eva}: NOPAT ${f.nopat} exceeds the capital charge ${f.charge}, so value was created.`,
    breakEven: (f) =>
      `Economic value added is ${f.eva}: NOPAT ${f.nopat} exactly equals the capital charge ${f.charge}, so value was neither created nor lost.`,
    destroyed: (f) =>
      `Economic value added is ${f.eva}: NOPAT ${f.nopat} does not cover the capital charge ${f.charge}, so value was lost.`,
  },
  profit: {
    profitable: (f) => `Net profit ${f.netProfit} is positive.`,
    notProfitable: (f) => `Net profit ${f.netProfit} is not positive.`,
  },
  profitWithoutValue:
    "There is an accounting profit but no value created: accounting profit deducts the interest on debt, not the cost of equity capital.",
  valueWithoutProfit: (f) =>
    `Net profit is not positive, but with interest and the R&D adjustment added back (${f.adjustment} after tax), NOPAT exceeds the capital charge.`,
  roic: (roic) =>
    roic === null
      ? "Return on invested capital is beyond the display range and is not shown."
      : `Return on invested capital is ${roic}%, for comparison only.`,
  principle:
    "Simplified basis: the capital charge already covers the cost of debt, so interest is added back after tax; R&D counts as an investment and is also added back after tax; construction in progress is not yet productive and is left out of capital. Accounting profit deducts interest on debt but not the cost of equity. Unrounded, EVA = (ROIC − cost rate) × adjusted capital; shown values may not match, and only the sign of EVA decides whether value was created. Other adjustments are out of scope.",
};

const words = { zh, en } as const;

/** The fixed note, the same on every surface. */
export const economicValueAddedPrinciple = (language: ClaimLanguage) => words[language].principle;

type Shown = Pick<EconomicValueAddedFigures, "adjustment" | "nopat" | "charge" | "eva" | "roic">;

/** The figures the claims quote, each passed through `format` (the page groups digits). */
export function economicValueAddedClaimFigures(
  result: Shown,
  input: Pick<EconomicValueAddedInput, "netProfit">,
  format: (value: string) => string = (value) => value,
): Figures {
  return {
    adjustment: format(result.adjustment),
    nopat: format(result.nopat),
    charge: format(result.charge),
    eva: format(result.eva),
    netProfit: format(fixed(hundredths(input.netProfit.trim()), 2)),
    roic: result.roic === null ? null : format(result.roic),
  };
}

/** The combination sentence: only profitable + destroyed and notProfitable + created have one. */
function combined(table: Language, claims: Claims, figures: Figures): string | undefined {
  if (claims.profit === "profitable" && claims.value === "destroyed")
    return table.profitWithoutValue;
  if (claims.profit === "notProfitable" && claims.value === "created")
    return table.valueWithoutProfit(figures);
  return undefined;
}

/** Each sentence in the answer's order: value, profit, the combination (if any), then ROIC. */
export function economicValueAddedClaimText(
  language: ClaimLanguage,
  claims: Claims,
  figures: Figures,
) {
  const table = words[language];
  return {
    value: table.value[claims.value](figures),
    profit: table.profit[claims.profit](figures),
    combined: combined(table, claims, figures),
    roic: table.roic(figures.roic),
  };
}
