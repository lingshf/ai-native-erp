import type { ShareBasedPaymentFigures } from "@erp/core/contracts/share-based-payment";
import type { ShareBasedPaymentKey } from "./share-based-payment-labels.ts";

// FAMA-58 (D1217): the entry preview read off the result: one entry a year — debit
// administrative expenses and credit capital reserve (other), the sides swapped in a reversal
// year — and one for the exercise. Lines whose amount is zero are left out.

type Account = Extract<ShareBasedPaymentKey, `sbp.account.${string}`>;
export interface EntryLine {
  readonly side: "debit" | "credit";
  readonly account: Account;
  /** Unsigned, in yuan. */
  readonly amount: string;
}
export interface Entry {
  /** The year, or null for the exercise. */
  readonly year: number | null;
  readonly lines: readonly EntryLine[];
}

const isZero = (amount: string) => /^-?0\.00$/u.test(amount);
const unsigned = (amount: string) => (amount.startsWith("-") ? amount.slice(1) : amount);

/** A year's entry; a negative expense swaps the sides. */
function yearEntry(year: number, expense: string): Entry {
  const amount = unsigned(expense);
  const [debit, credit]: readonly [Account, Account] = expense.startsWith("-")
    ? ["sbp.account.reserve", "sbp.account.expense"]
    : ["sbp.account.expense", "sbp.account.reserve"];
  return {
    year,
    lines: [
      { side: "debit", account: debit, amount },
      { side: "credit", account: credit, amount },
    ],
  };
}

/** The exercise entry: cash and the transfer debited, share capital and premium credited. */
function exerciseEntry(exercise: NonNullable<ShareBasedPaymentFigures["exercise"]>): Entry {
  const lines: EntryLine[] = [
    { side: "debit", account: "sbp.account.cash", amount: exercise.cash },
    { side: "debit", account: "sbp.account.reserve", amount: exercise.transfer },
    { side: "credit", account: "sbp.account.capital", amount: exercise.shareCapital },
    { side: "credit", account: "sbp.account.premium", amount: exercise.premium },
  ];
  return { year: null, lines: lines.filter(({ amount }) => !isZero(amount)) };
}

/** Every entry with a non-zero amount, the years first. */
export function shareBasedPaymentEntries(result: ShareBasedPaymentFigures): Entry[] {
  const years = result.years
    .filter(({ expense }) => !isZero(expense))
    .map(({ year, expense }) => yearEntry(year, expense));
  return result.exercise ? [...years, exerciseEntry(result.exercise)] : years;
}
