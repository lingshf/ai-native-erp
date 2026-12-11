import type {
  FlexibleBudgetFigures,
  FlexibleBudgetVariance,
  OverheadVarianceKind,
} from "@erp/core/contracts/flexible-budget";

// AI-LEN-02 (D1162): the MA-5 demo answer grows with its inputs only through the seven amounts
// it quotes. Their integer digits are bounded by the input limits (10¹², a smallest divisor of
// 0.000001) through the formulas of `flexible-budget-calc.ts`, as derived in the task book's
// design section 1 (`design/tasks/AI-LEN-02-ma5-en-length.md`).
const profitDigits = { flexibleVariance: 37, volumeVariance: 37 } as const;
const overheadTotalDigits = 37;
const overheadDigits: Readonly<Record<OverheadVarianceKind, number>> = {
  variableSpending: 37,
  variableEfficiency: 37,
  fixedSpending: 13,
  fixedVolume: 31,
};

type QuotedAmount = { readonly name: string; readonly amount: string; readonly maxDigits: number };

/** The seven amounts the answer quotes, each with its integer digit bound. */
export function quotedAmounts({ rows, overhead }: FlexibleBudgetFigures): QuotedAmount[] {
  const profit = rows.find(({ key }) => key === "operatingProfit");
  if (!profit) throw new Error("MA-5 has an operating profit row");
  return [
    {
      name: "flexibleVariance",
      ...amountOf(profit.flexibleVariance, profitDigits.flexibleVariance),
    },
    { name: "volumeVariance", ...amountOf(profit.volumeVariance, profitDigits.volumeVariance) },
    { name: "overheadTotal", ...amountOf(overhead.total, overheadTotalDigits) },
    ...overhead.variances.map(({ kind, ...variance }) => ({
      name: kind,
      ...amountOf(variance, overheadDigits[kind]),
    })),
  ];
}
const amountOf = ({ amount }: FlexibleBudgetVariance, maxDigits: number) => ({ amount, maxDigits });

/** The integer digits of a decimal string, without its sign. */
export const integerDigits = (amount: string) =>
  amount.replace(/^-/u, "").split(".")[0]?.length ?? 0;

/**
 * The structural bound: `result` with each quoted amount at its widest negative value, every
 * verdict unfavourable and carrying the rounding note. The amounts cannot all reach these values
 * at once, so no valid input yields a longer answer.
 */
export function structuralBound(result: FlexibleBudgetFigures): FlexibleBudgetFigures {
  const widest = (digits: number): FlexibleBudgetVariance => ({
    amount: `-${"9".repeat(digits)}.99`,
    verdict: "unfavourable",
    roundingNote: true,
  });
  return {
    ...result,
    rows: result.rows.map((row) =>
      row.key === "operatingProfit"
        ? {
            ...row,
            flexibleVariance: widest(profitDigits.flexibleVariance),
            volumeVariance: widest(profitDigits.volumeVariance),
          }
        : row,
    ),
    overhead: {
      ...result.overhead,
      total: widest(overheadTotalDigits),
      variances: result.overhead.variances.map(({ kind }) => ({
        kind,
        ...widest(overheadDigits[kind]),
      })),
    },
  };
}
