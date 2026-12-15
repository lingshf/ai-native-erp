import type { ShareBasedPaymentFigures } from "./share-based-payment-calc.ts";
import type { ShareBasedPaymentClaims } from "./share-based-payment-claims.ts";
import type { ShareBasedPaymentInput } from "./share-based-payment-fields.ts";

// FAMA-58 (D1217, S63 rule 31): the words for each claim value and the fixed note, in Chinese
// and English. The page, the demo answer and the Copilot instruction all take their sentences
// from here, chosen only by `result.claims`, so the three surfaces cannot say different things.
// One reversal sentence names every reversal year with the amount credited in each (D1219).

export type ClaimLanguage = "zh" | "en";
/** A year whose expense is negative, with the amount credited (no sign), formatted. */
export interface ShareBasedPaymentReversal {
  readonly year: number;
  readonly amount: string;
}
/** The figures a claim may quote, already formatted for the language. */
export interface ShareBasedPaymentClaimFigures {
  readonly total: string;
  readonly reversals: readonly ShareBasedPaymentReversal[];
  readonly vested: string;
  readonly persons: string;
  readonly transfer: string;
  readonly remaining: string;
}
type Claims = ShareBasedPaymentClaims;
type Figures = ShareBasedPaymentClaimFigures;
type Say = (figures: Figures) => string;
interface Language {
  readonly noReversal: Say;
  readonly reversal: (reversals: readonly ShareBasedPaymentReversal[]) => string;
  readonly exercise: Record<Claims["exercise"], Say>;
  readonly principle: string;
}

const zh: Language = {
  noReversal: (f) => `等待期内各年确认的费用都不为负，累计成本 ${f.total}。`,
  reversal: (list) =>
    `第 ${list.map((r) => r.year).join("、")} 年预计可行权人数下降，累计成本低于上年，当年${list.length > 1 ? "分别" : ""}冲减管理费用 ${list.map((r) => r.amount).join("、")}。`,
  exercise: {
    full: (f) => `可行权的 ${f.vested} 人全部行权，资本公积—其他资本公积 ${f.transfer} 全部转出。`,
    partial: (f) =>
      `${f.persons} 人行权，转出资本公积—其他资本公积 ${f.transfer}；其余 ${f.remaining} 不冲回已确认的费用。`,
    none: () => "本页未录入行权。",
  },
  principle:
    "本页只处理以权益结算、只附服务期限条件的股票期权，授予日公允价值直接输入；授予日后公允价值变动不调整成本。每年末按最新估计的可行权人数重算累计成本，修正的影响只进入当年，当年费用可以为负。舍入只发生在累计数上，各年费用之和等于实际可行权人数的总成本。行权只在权益内部结转，不影响损益；未行权部分不冲回已确认的费用。",
};

/** "2", "2 and 3", "2, 3 and 4". */
const series = (items: readonly string[]) =>
  items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : (items[0] ?? "");

const en: Language = {
  noReversal: (f) => `No year's expense is negative; the cumulative cost is ${f.total}.`,
  reversal: (list) => {
    const years = series(list.map((r) => String(r.year)));
    const amounts = series(list.map((r) => r.amount));
    return list.length > 1
      ? `Years ${years}: lower vesting estimates cut the cumulative cost; ${amounts} credited to administrative expenses respectively.`
      : `Year ${years}: a lower vesting estimate cut the cumulative cost; ${amounts} credited to administrative expenses.`;
  },
  exercise: {
    full: (f) =>
      `All ${f.vested} vested persons exercised; the whole ${f.transfer} of capital reserve (other) is transferred out.`,
    partial: (f) =>
      `${f.persons} persons exercised; ${f.transfer} moved out of capital reserve (other); the other ${f.remaining} reverses no recognised expense.`,
    none: () => "No exercise was entered on this page.",
  },
  principle:
    "Equity-settled, service-only options at grant-date fair value. Yearly re-estimates of vesting hit that year alone, so an expense may be negative. Only cumulatives are rounded. Exercise stays in equity; the unexercised part reverses no expense.",
};

const words = { zh, en } as const;

/** The fixed note, the same on every surface. */
export const shareBasedPaymentPrinciple = (language: ClaimLanguage) => words[language].principle;

type Shown = Pick<ShareBasedPaymentFigures, "years" | "vested" | "totalExpense" | "exercise">;
const unsigned = (amount: string) => (amount.startsWith("-") ? amount.slice(1) : amount);

/** The figures the claims quote, each passed through `format` (the page groups digits). */
export function shareBasedPaymentClaimFigures(
  result: Shown,
  input: Pick<ShareBasedPaymentInput, "exercisedPersons">,
  format: (value: string) => string = (value) => value,
): Figures {
  const reversals = result.years.filter(({ expense }) => expense.startsWith("-"));
  return {
    total: format(result.totalExpense),
    reversals: reversals.map(({ year, expense }) => ({ year, amount: format(unsigned(expense)) })),
    vested: format(String(result.vested)),
    persons: format(String(BigInt(input.exercisedPersons.trim()))),
    transfer: format(result.exercise?.transfer ?? "0.00"),
    remaining: format(result.exercise?.remaining ?? result.totalExpense),
  };
}

/** The sentences in the answer's order: the reversal claim (one for all years), then exercise. */
export function shareBasedPaymentClaimText(
  language: ClaimLanguage,
  claims: Claims,
  figures: Figures,
) {
  const table = words[language];
  return {
    reversal:
      claims.reversal === "some" ? table.reversal(figures.reversals) : table.noReversal(figures),
    exercise: table.exercise[claims.exercise](figures),
  };
}
