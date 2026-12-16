import type {
  DividendPolicyClaims,
  DividendPolicyComparison,
  DividendPolicyResidual,
} from "./dividend-policy-claims.ts";

// FAMA-68 (D1265 ④, S63 rule 31, D1253 ②): the words for each claim value and the teaching
// paragraph, in Chinese and English. The page, the demo answer and the Copilot instruction take
// their sentences from here, chosen only by `result.claims` (and, for no residual dividend,
// whether new equity is needed), so the three surfaces cannot say different things. Every
// quoted amount is unsigned: the fixed-higher sentence quotes −Δ.

export type ClaimLanguage = "zh" | "en";
/** The figures the sentences quote, already formatted for the language. */
export interface DividendPolicyClaimFigures {
  readonly equityNeed: string;
  readonly residualDividend: string;
  readonly externalEquity: string;
  readonly fixedDividend: string;
  /** p as the page shows it, e.g. 40.00%. */
  readonly payoutRatio: string;
  /** |Δ|: how much more the higher-paying policy pays. */
  readonly differenceSize: string;
  /** Whether the residual policy must raise new equity (Xr > 0). */
  readonly raisesEquity: boolean;
}
/** `none` has two sentences: with new equity to raise (`short`) or without (`exact`). */
type ResidualSentence = "pays" | "short" | "exact";
type Say = (figures: DividendPolicyClaimFigures) => string;
interface Language {
  readonly residual: Record<ResidualSentence, Say>;
  readonly comparison: Record<DividendPolicyComparison, Say>;
  readonly teaching: readonly string[];
}

const zh: Language = {
  residual: {
    pays: (f) =>
      `本年净利润高于投资所需权益资金 ${f.equityNeed}，按剩余股利政策先满足投资需要，剩余的 ${f.residualDividend} 作为股利发放。`,
    short: (f) =>
      `本年净利润低于投资所需权益资金 ${f.equityNeed}，按剩余股利政策不发放股利，还需外部权益筹资 ${f.externalEquity}。`,
    exact: (f) =>
      `本年净利润恰好等于投资所需权益资金 ${f.equityNeed}，按剩余股利政策不发放股利，也无需外部权益筹资。`,
  },
  comparison: {
    residual_higher: (f) =>
      `按固定股利支付率政策，股利为净利润的 ${f.payoutRatio}，即 ${f.fixedDividend}；剩余股利政策的股利多 ${f.differenceSize}。`,
    fixed_higher: (f) =>
      `按固定股利支付率政策，股利为净利润的 ${f.payoutRatio}，即 ${f.fixedDividend}；固定股利支付率政策的股利多 ${f.differenceSize}。`,
    equal: (f) =>
      `按固定股利支付率政策，股利为净利润的 ${f.payoutRatio}，即 ${f.fixedDividend}；两种政策的股利相同。`,
  },
  teaching: [
    "剩余股利政策：目标资本结构决定投资所需的权益资金，净利润先满足它，剩余部分才作为股利发放。",
    "固定股利支付率政策：每年按净利润的固定比例发放股利，股利随利润变动。",
    "两种政策下，本年股利加留存收益都等于本年净利润。",
  ],
};

const en: Language = {
  residual: {
    pays: (f) =>
      `Net income exceeds the equity the investment needs (${f.equityNeed}), so the residual policy funds the investment first and pays the remaining ${f.residualDividend} as dividends.`,
    short: (f) =>
      `Net income is below the equity the investment needs (${f.equityNeed}), so the residual policy pays no dividend and ${f.externalEquity} of new equity must be raised.`,
    exact: (f) =>
      `Net income exactly equals the equity the investment needs (${f.equityNeed}), so the residual policy pays no dividend and no new equity is needed.`,
  },
  comparison: {
    residual_higher: (f) =>
      `Under the fixed payout policy the dividend is ${f.payoutRatio} of net income, or ${f.fixedDividend}; the residual policy pays ${f.differenceSize} more.`,
    fixed_higher: (f) =>
      `Under the fixed payout policy the dividend is ${f.payoutRatio} of net income, or ${f.fixedDividend}; the fixed payout policy pays ${f.differenceSize} more.`,
    equal: (f) =>
      `Under the fixed payout policy the dividend is ${f.payoutRatio} of net income, or ${f.fixedDividend}; both policies pay the same dividend.`,
  },
  teaching: [
    "Residual policy: the target capital structure sets the equity the investment needs; net income meets it first, and only the rest is paid as dividends.",
    "Fixed payout policy: each year a fixed share of net income is paid as dividends, so the dividend moves with profit.",
    "Under both policies, this year's dividend plus retained earnings equals this year's net income.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const dividendPolicyTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The shown result the sentences read; amounts as decimal strings. */
export interface DividendPolicyClaimSource {
  readonly equityNeed: string;
  readonly residualDividend: string;
  readonly externalEquity: string;
  readonly fixedDividend: string;
  readonly difference: string;
}

const isZero = (value: string) => /^-?0(?:\.0+)?$/u.test(value);

/**
 * The figures the sentences quote: amounts passed through `format` (the page groups digits) and
 * the payout ratio as given, already shown as a percentage.
 */
export function dividendPolicyClaimFigures(
  result: DividendPolicyClaimSource,
  payoutRatio: string,
  format: (value: string) => string = (value) => value,
): DividendPolicyClaimFigures {
  return {
    equityNeed: format(result.equityNeed),
    residualDividend: format(result.residualDividend),
    externalEquity: format(result.externalEquity),
    fixedDividend: format(result.fixedDividend),
    payoutRatio,
    differenceSize: format(result.difference.replace(/^-/u, "")),
    raisesEquity: !isZero(result.externalEquity),
  };
}

function residualSentence(
  residual: DividendPolicyResidual,
  raisesEquity: boolean,
): ResidualSentence {
  if (residual === "pays") return "pays";
  return raisesEquity ? "short" : "exact";
}

/** The claim sentences: the residual policy's dividend, then the comparison. */
export function dividendPolicyClaimText(
  language: ClaimLanguage,
  claims: DividendPolicyClaims,
  figures: DividendPolicyClaimFigures,
): readonly string[] {
  const table = words[language];
  const residual = table.residual[residualSentence(claims.residual, figures.raisesEquity)];
  return [residual(figures), table.comparison[claims.comparison](figures)];
}
