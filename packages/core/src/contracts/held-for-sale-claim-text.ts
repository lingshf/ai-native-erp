import type {
  HeldForSaleClaims,
  HeldForSaleClassification,
  HeldForSaleRemeasurement,
} from "./held-for-sale-claims.ts";

// FAMA-64 (D1256 ④, S63 rule 31): the words for each claim value and the fixed principle, in
// Chinese and English. The page, the demo answer and the Copilot instruction take their sentences
// from here, chosen only by `result.claims`, so the three surfaces cannot say different things.
// Every quoted amount is unsigned: no shown figure is negative.

export type ClaimLanguage = "zh" | "en";
/** The amounts the sentences quote, already formatted for the language. */
export interface HeldForSaleClaimFigures {
  readonly bookValue: string;
  readonly classificationImpairment: string;
  readonly closingImpairment: string;
  readonly reversal: string;
  readonly unrecognisedIncrease: string;
}
type Say = (figures: HeldForSaleClaimFigures) => string;
interface Language {
  readonly classification: Record<HeldForSaleClassification, Say>;
  readonly remeasurement: Record<HeldForSaleRemeasurement, Say>;
  /** Said before the capped sentence when part of the increase is reversed. */
  readonly cappedReversal: Say;
  readonly principle: readonly string[];
}

const zh: Language = {
  classification: {
    impaired: (f) => `划分为持有待售时减记 ${f.classificationImpairment}，确认资产减值损失。`,
    none: () => "划分时账面价值不高于公允价值减去出售费用后的净额，不减记。",
  },
  remeasurement: {
    impairment: (f) => `资产负债表日继续减记 ${f.closingImpairment}，确认资产减值损失。`,
    reversal: (f) => `在划分后确认的减值内转回 ${f.reversal}，计入当期损益。`,
    capped: (f) =>
      `账面价值以划分时的 ${f.bookValue} 为限，净额增加中 ${f.unrecognisedIncrease} 不确认。`,
    none: () => "资产负债表日净额等于账面价值，不调整。",
  },
  cappedReversal: (f) => `在划分后确认的减值内转回 ${f.reversal}；`,
  principle: [
    "划分为持有待售时，按账面价值与公允价值减去出售费用后的净额孰低计量。",
    "持有待售期间不计提折旧。",
    "资产负债表日净额增加的，在划分后确认的减值金额内转回；划分前确认的减值不转回。",
  ],
};

const en: Language = {
  classification: {
    impaired: (f) =>
      `At classification it is written down by ${f.classificationImpairment}, an impairment loss.`,
    none: () =>
      "At classification the carrying amount is not above fair value less costs to sell; no write-down.",
  },
  remeasurement: {
    impairment: (f) =>
      `At the reporting date it is written down by a further ${f.closingImpairment}, an impairment loss.`,
    reversal: (f) =>
      `${f.reversal} is reversed within the impairment recognised since classification, through profit or loss.`,
    capped: (f) =>
      `The carrying amount is capped at ${f.bookValue}, its amount at classification; ${f.unrecognisedIncrease} of the increase is not recognised.`,
    none: () => "At the reporting date the net amount equals the carrying amount; no adjustment.",
  },
  cappedReversal: (f) => `${f.reversal} is reversed within the impairment since classification. `,
  principle: [
    "At classification, the asset is measured at the lower of its carrying amount and fair value less costs to sell.",
    "It is not depreciated while held for sale.",
    "A later increase is reversed only up to the impairment recognised since classification; impairment recognised before classification is not reversed.",
  ],
};

const words = { zh, en } as const;

/** The fixed principle's three sentences, the same on every surface. */
export const heldForSalePrinciple = (language: ClaimLanguage) => words[language].principle;

/** The amounts the sentences quote, each passed through `format` (the page groups digits). */
export function heldForSaleClaimFigures(
  result: HeldForSaleClaimFigures,
  format: (value: string) => string = (value) => value,
): HeldForSaleClaimFigures {
  return {
    bookValue: format(result.bookValue),
    classificationImpairment: format(result.classificationImpairment),
    closingImpairment: format(result.closingImpairment),
    reversal: format(result.reversal),
    unrecognisedIncrease: format(result.unrecognisedIncrease),
  };
}

/**
 * The two claim sentences: at classification, then at the reporting date. A capped increase
 * reverses the whole impairment since classification first, which is nonzero exactly when the
 * classification was `impaired`.
 */
export function heldForSaleClaimText(
  language: ClaimLanguage,
  claims: HeldForSaleClaims,
  figures: HeldForSaleClaimFigures,
) {
  const table = words[language];
  const capped = claims.remeasurement === "capped" && claims.classification === "impaired";
  return {
    classification: table.classification[claims.classification](figures),
    remeasurement:
      (capped ? table.cappedReversal(figures) : "") +
      table.remeasurement[claims.remeasurement](figures),
  };
}
