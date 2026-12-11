import { roundedUnits } from "./exact-decimal.ts";

// FAMA-47 (D1136 ③): MA-19's short-term loans, apart from the cash flows so each reads alone.
// A loan is taken at the start of a quarter in multiples of the unit; repayments come at the end
// of a quarter, earliest loan first, each part with its own interest from the quarter it was
// borrowed to the quarter it is repaid, both counted.

/** The financing conditions: cents, and the quarterly rate in ten-thousandths. */
export interface FinancingTerms {
  readonly minimumCash: bigint;
  readonly borrowUnit: bigint;
  readonly interestRate: bigint;
}
const RATE_SCALE = 10_000n;
export const sum = (values: readonly bigint[]) =>
  values.reduce((total, value) => total + value, 0n);
/** amount × rate, rounded half away from zero to the cent. */
export const share = (amount: bigint, rate: bigint) => roundedUnits(amount * rate, RATE_SCALE);
/** Interest on one loan's part over the quarters from `from` to `to`, both counted. */
export const interestOn = (principal: bigint, rate: bigint, from: number, to: number) =>
  share(principal * BigInt(to - from + 1), rate);

export interface Loan {
  readonly borrowedIn: number;
  owed: bigint;
}
export interface Part {
  readonly borrowedIn: number;
  readonly principal: bigint;
  readonly interest: bigint;
}

/** Earliest loans first: how `principal` is taken from them, and each part's interest. */
function partsOf(loans: readonly Loan[], principal: bigint, rate: bigint, quarter: number): Part[] {
  const parts: Part[] = [];
  let left = principal;
  for (const loan of loans) {
    if (left === 0n) break;
    const taken = loan.owed < left ? loan.owed : left;
    if (taken === 0n) continue;
    parts.push({
      borrowedIn: loan.borrowedIn,
      principal: taken,
      interest: interestOn(taken, rate, loan.borrowedIn, quarter),
    });
    left -= taken;
  }
  return parts;
}

export const interestOf = (parts: readonly Part[]) => sum(parts.map((part) => part.interest));

/**
 * The largest multiple of the unit, no more than what is owed, that leaves at least the minimum
 * after its interest. Interest never falls as the principal grows, so a binary search finds it.
 */
function largestRepayment(terms: FinancingTerms, loans: Loan[], before: bigint, quarter: number) {
  const { borrowUnit: unit, minimumCash, interestRate } = terms;
  const leaves = (units: bigint) => {
    const principal = units * unit;
    return before - principal - interestOf(partsOf(loans, principal, interestRate, quarter));
  };
  let low = 0n;
  let high = sum(loans.map((loan) => loan.owed)) / unit;
  while (low < high) {
    const middle = (low + high + 1n) / 2n;
    if (leaves(middle) >= minimumCash) low = middle;
    else high = middle - 1n;
  }
  return partsOf(loans, low * unit, interestRate, quarter);
}

/** The smallest multiple of the unit that brings the balance up to the minimum. */
const smallestLoan = (shortfall: bigint, unit: bigint) => ((shortfall + unit - 1n) / unit) * unit;

interface Financing {
  readonly borrowed: bigint;
  readonly parts: readonly Part[];
}

/** Borrow at the start of the quarter below the minimum; repay at its end above it. */
export function financeQuarter(
  terms: FinancingTerms,
  loans: Loan[],
  before: bigint,
  quarter: number,
): Financing {
  const { minimumCash, borrowUnit } = terms;
  if (before < minimumCash) {
    const borrowed = smallestLoan(minimumCash - before, borrowUnit);
    loans.push({ borrowedIn: quarter, owed: borrowed });
    return { borrowed, parts: [] };
  }
  if (before === minimumCash || loans.every((loan) => loan.owed === 0n))
    return { borrowed: 0n, parts: [] };
  const parts = largestRepayment(terms, loans, before, quarter);
  for (const part of parts) {
    const loan = loans.find((each) => each.borrowedIn === part.borrowedIn);
    if (loan) loan.owed -= part.principal;
  }
  return { borrowed: 0n, parts };
}
