import type { GovernmentGrantClaims } from "./government-grant-claims.ts";

// FAMA-52 (D1173 ③, S63 rule 31): the words for each claim value, in Chinese and English. The
// page's notes, the demo answer and the Copilot instruction all take their sentences from here,
// chosen only by `result.claims`, so the three surfaces cannot say different things. A gross net
// of `none` says nothing.

export type ClaimLanguage = "zh" | "en";
/** The shown amounts a claim may quote, already formatted for the language. */
export interface ClaimFigures {
  /** C − R − G: what the net method depreciates (the net method's total). */
  readonly netBase: string;
  readonly residual: string;
}
type Claims = GovernmentGrantClaims;
interface Language {
  readonly effect: {
    readonly sameEveryYear: string;
    readonly roundingOnly: (first: number, years: number) => string;
  };
  readonly coverage: Record<Claims["coverage"], (figures: ClaimFigures) => string>;
  readonly grossNegative: (first: number, years: number) => string;
}

const zh: Language = {
  effect: {
    sameEveryYear:
      "两种方法每年计入损益的金额相同，只是列报不同：总额法分列折旧与其他收益，净额法只列较少的折旧。",
    roundingOnly: (first, years) =>
      `两种方法合计相同；按分舍入，第 ${first} 年起有 ${years} 年相差，每年不超过 0.02 元。`,
  },
  coverage: {
    partial: ({ netBase }) => `净额法按扣除补助后的 ${netBase} 计提折旧。`,
    full: ({ residual }) =>
      `补助覆盖全部应折旧金额，净额法下各年折旧为 0.00，资产只剩残值 ${residual}。`,
  },
  grossNegative: (first, years) =>
    `按分舍入，总额法第 ${first} 年起有 ${years} 年摊销比折旧多 0.01 元，当年净影响为 −0.01 元；这是舍入造成的，同年净额法折旧不为负，合计仍与净额法相同。`,
};

/** "1 year", "7 years". */
const yearCount = (years: number) => `${years} year${years === 1 ? "" : "s"}`;

const en: Language = {
  effect: {
    sameEveryYear:
      "Both methods put the same amount into profit or loss every year; only the presentation differs: the gross method shows depreciation and other income separately, the net method only a smaller depreciation.",
    roundingOnly: (first, years) =>
      `Both methods have the same total; rounded to the cent, they differ in ${yearCount(years)} from year ${first}, by no more than 0.02 a year.`,
  },
  coverage: {
    partial: ({ netBase }) =>
      `The net method depreciates the ${netBase} left after deducting the grant.`,
    full: ({ residual }) =>
      `The grant covers the whole depreciable amount: net-method depreciation is 0.00 each year and the asset keeps only its residual value of ${residual}.`,
  },
  grossNegative: (first, years) =>
    `Rounded to the cent, the gross method releases 0.01 more than it depreciates in ${yearCount(years)} from year ${first}, a net effect of −0.01; this is rounding: the net method's depreciation is not negative and the totals still agree.`,
};

const words = { zh, en } as const;

/** Each claim's sentence in the answer's order; an empty string where nothing is said. */
export function governmentGrantClaimText(
  language: ClaimLanguage,
  claims: Claims,
  figures: ClaimFigures,
) {
  const table = words[language];
  // The first year is null exactly when the claim is `sameEveryYear` or `none`.
  const { firstDifferentYear: differing, firstNegativeYear: negative } = claims;
  return {
    effect:
      differing === null
        ? table.effect.sameEveryYear
        : table.effect.roundingOnly(differing, claims.differentYears),
    grossNegative: negative === null ? "" : table.grossNegative(negative, claims.negativeYears),
    coverage: table.coverage[claims.coverage](figures),
  };
}
