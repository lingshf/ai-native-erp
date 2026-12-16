import type { NonmonetaryExchangeFigures } from "./nonmonetary-exchange-calc.ts";
import type {
  NonmonetaryExchangeBasis,
  NonmonetaryExchangeClaims,
  NonmonetaryExchangeGainLoss,
} from "./nonmonetary-exchange-claims.ts";

// FAMA-62 (D1240 ⑥, S63 rule 31): the words for each claim value, the ratio line, the comparison
// and the fixed principle, in Chinese and English. The page, the demo answer and the Copilot
// instruction take their sentences from here, chosen only by `result.claims`, so the three
// surfaces cannot say different things. Amounts are said without a sign; the words say debit
// or credit. Nothing here judges the other column's gain or loss.

export type ClaimLanguage = "zh" | "en";
/** The amounts the sentences quote, unsigned and already formatted for the language. */
export interface NonmonetaryExchangeClaimFigures {
  readonly cost: string;
  readonly gain: string;
  /** The other basis's cost, or undefined when that column does not apply. */
  readonly alternativeCost: string | undefined;
}
type Say = (amount: string) => string;
interface Language {
  readonly ratio: Say;
  readonly basis: Record<NonmonetaryExchangeBasis, Say>;
  readonly gainLoss: Record<Exclude<NonmonetaryExchangeGainLoss, "none">, Say>;
  readonly noGainLoss: string;
  readonly alternative: Record<NonmonetaryExchangeBasis, Say>;
  readonly alternativeMissing: string;
  readonly principle: string;
}

const zh: Language = {
  ratio: (ratio) => `补价比例 ${ratio}，低于 25%，属于非货币性资产交换。`,
  basis: {
    fairValue: (cost) =>
      `具有商业实质且公允价值能够可靠计量，以公允价值为基础计量：换入资产成本 = 换出资产公允价值 + 支付的补价 − 收到的补价 + 相关税费 = ${cost}。`,
    carryingAmount: (cost) =>
      `以账面价值为基础计量，换入资产成本 = 换出资产账面价值 + 支付的补价 − 收到的补价 + 相关税费 = ${cost}，不确认损益。`,
  },
  gainLoss: {
    gain: (amount) => `公允价值高于账面价值，差额 ${amount} 贷记资产处置损益。`,
    loss: (amount) => `公允价值低于账面价值，差额 ${amount} 借记资产处置损益。`,
  },
  noGainLoss: "公允价值等于账面价值，不确认损益。",
  alternative: {
    fairValue: (cost) => `对照：以账面价值为基础时，换入资产成本为 ${cost}。`,
    carryingAmount: (cost) => `对照：以公允价值为基础时，换入资产成本为 ${cost}。`,
  },
  alternativeMissing: "对照：以账面价值为基础时，换入资产成本不为正，不适用。",
  principle:
    "按 CAS 7（2019 年修订），支付补价方的补价比例 = 支付的补价 ÷（支付的补价 + 换出资产公允价值），收到补价方的补价比例 = 收到的补价 ÷ 换出资产公允价值，低于 25% 才属于非货币性资产交换；具有商业实质且公允价值能够可靠计量时，以公允价值为基础计量并确认换出资产的损益，否则以账面价值为基础计量，不确认损益；支付的补价加入、收到的补价减去换入资产成本，相关税费计入成本。不含增值税。",
};

const en: Language = {
  ratio: (ratio) => `The boot ratio is ${ratio}, below 25%: a non-monetary asset exchange.`,
  basis: {
    fairValue: (cost) =>
      `With commercial substance and a reliably measurable fair value, it is measured at fair value: the cost of the asset received = the fair value given up + boot paid − boot received + related taxes = ${cost}.`,
    carryingAmount: (cost) =>
      `It is measured at carrying amount: the cost of the asset received = the carrying amount given up + boot paid − boot received + related taxes = ${cost}; no gain or loss is recognised.`,
  },
  gainLoss: {
    gain: (amount) =>
      `The fair value is above the carrying amount; the ${amount} difference is credited to asset disposal gains and losses.`,
    loss: (amount) =>
      `The fair value is below the carrying amount; the ${amount} difference is debited to asset disposal gains and losses.`,
  },
  noGainLoss: "The fair value equals the carrying amount; no gain or loss is recognised.",
  alternative: {
    fairValue: (cost) => `For comparison, at carrying amount the cost would be ${cost}.`,
    carryingAmount: (cost) => `For comparison, at fair value the cost would be ${cost}.`,
  },
  alternativeMissing:
    "For comparison, the carrying-amount basis does not apply: its cost would not be positive.",
  principle:
    "CAS 7 (2019): the boot ratio is boot paid ÷ (boot paid + fair value given up), or boot received ÷ fair value given up, and must be below 25%. With commercial substance and a reliable fair value, measure at fair value and recognise the disposal gain or loss; otherwise measure at carrying amount with none. Boot paid adds to the cost, boot received reduces it, and related taxes are included. VAT excluded.",
};

const words = { zh, en } as const;

/** The fixed principle, the same on every surface. */
export const nonmonetaryExchangePrinciple = (language: ClaimLanguage) => words[language].principle;

/** The ratio line the result area and the answer open with. */
export const nonmonetaryExchangeRatioText = (language: ClaimLanguage, ratio: string) =>
  words[language].ratio(ratio);

type Shown = Pick<NonmonetaryExchangeFigures, "cost" | "gain" | "alternative">;
const unsigned = (amount: string) => (amount.startsWith("-") ? amount.slice(1) : amount);

/** The amounts the sentences quote, each passed through `format` (the page groups digits). */
export function nonmonetaryExchangeClaimFigures(
  result: Shown,
  format: (value: string) => string = (value) => value,
): NonmonetaryExchangeClaimFigures {
  return {
    cost: format(result.cost),
    gain: format(unsigned(result.gain)),
    alternativeCost: result.alternative ? format(result.alternative.cost) : undefined,
  };
}

/**
 * The claim sentences in the answer's order: the basis with its cost, the gain or loss (empty at
 * carrying amount, where the basis sentence already says none) and the comparison's cost.
 */
export function nonmonetaryExchangeClaimText(
  language: ClaimLanguage,
  claims: NonmonetaryExchangeClaims,
  figures: NonmonetaryExchangeClaimFigures,
) {
  const table = words[language];
  const alternative =
    figures.alternativeCost === undefined
      ? table.alternativeMissing
      : table.alternative[claims.basis](figures.alternativeCost);
  return {
    basis: table.basis[claims.basis](figures.cost),
    gainLoss: gainLossText(table, claims, figures.gain),
    alternative,
  };
}

function gainLossText(table: Language, claims: NonmonetaryExchangeClaims, gain: string) {
  if (claims.basis === "carryingAmount") return "";
  return claims.gainLoss === "none" ? table.noGainLoss : table.gainLoss[claims.gainLoss](gain);
}
