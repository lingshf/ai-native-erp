// FAMA-47 (D1136) AC 1–2: over 500 seeded random inputs, up to case 9's size, the three identities
// hold to the cent; a quarter that borrows ends at or above the minimum and never also repays;
// repayments take the earliest loans first, each part with its own interest; and each repayment
// is the largest multiple of the unit that still leaves the minimum. The loans are followed here
// independently of the calculation, from its own rows.
import { type CashBudgetInput, calculateCashBudget } from "@erp/core/application";
import { describe, expect, it } from "vitest";

/** A seeded linear congruential generator: the same cases on every run. */
function generator(seed: number) {
  let state = BigInt(seed);
  return (bound: bigint) => {
    state = (state * 6364136223846793005n + 1442695040888963407n) % 2n ** 64n;
    return (state >> 11n) % bound;
  };
}

const decimal = (cents: bigint) => {
  const size = cents < 0n ? -cents : cents;
  return `${cents < 0n ? "-" : ""}${size / 100n}.${String(size % 100n).padStart(2, "0")}`;
};
const cents = (amount: string) => {
  const [whole = "0", fraction = ""] = amount.replace("-", "").split(".");
  const size = BigInt(whole + fraction.padEnd(2, "0"));
  return amount.startsWith("-") ? -size : size;
};
const sum = (amounts: readonly string[]) => amounts.reduce((total, a) => total + cents(a), 0n);
/** amount × rate (in hundredths of a percent) × quarters, half away from zero to the cent. */
const interestOn = (principal: bigint, rate: bigint, quarters: number) =>
  (principal * rate * BigInt(quarters) * 2n + 10_000n) / 20_000n;

type Quarterly = readonly [string, string, string, string];

/** Amounts of a random size, so some years never borrow and some borrow every quarter. */
function randomInput(next: (bound: bigint) => bigint): CashBudgetInput {
  const amount = () => decimal(next(10n ** (next(11n) + 1n)));
  const quarterly = (): Quarterly => [amount(), amount(), amount(), amount()];
  const rate = () => decimal(next(10_001n));
  return {
    sales: quarterly(),
    collectRate: rate(),
    openingReceivables: amount(),
    purchaseRate: rate(),
    payRate: rate(),
    openingPayables: amount(),
    otherExpenses: quarterly(),
    capitalSpending: quarterly(),
    dividends: quarterly(),
    openingCash: amount(),
    minimumCash: amount(),
    borrowUnit: decimal(next(10n ** (next(9n) + 1n)) + 1n),
    interestRate: rate(),
  };
}

function checkYear(input: CashBudgetInput) {
  const result = calculateCashBudget(input);
  if (result.status !== "ok") throw new Error(JSON.stringify(input));
  const { quarters, totals, display } = result;
  expect(cents(result.closingReceivables)).toBe(
    cents(input.openingReceivables) + sum(input.sales) - cents(totals.collections),
  );
  expect(cents(result.closingPayables)).toBe(
    cents(input.openingPayables) + cents(display.totals.purchases) - cents(display.totals.payments),
  );
  expect(cents(result.endingCash)).toBe(
    cents(input.openingCash) +
      cents(totals.collections) -
      cents(totals.disbursements) +
      cents(totals.borrowed) -
      cents(totals.repaid) -
      cents(totals.interest),
  );
  checkFinancing(input, quarters);
  return quarters;
}

type Quarters = Extract<ReturnType<typeof calculateCashBudget>, { status: "ok" }>["quarters"];

function checkFinancing(input: CashBudgetInput, quarters: Quarters) {
  const minimum = cents(input.minimumCash);
  const unit = cents(input.borrowUnit);
  const rate = cents(input.interestRate);
  const loans: { borrowedIn: number; owed: bigint }[] = [];
  for (const q of quarters) {
    const before = cents(q.beforeFinancing);
    const borrowed = cents(q.borrowed);
    const repaid = cents(q.repaid);
    if (borrowed > 0n) {
      expect(repaid).toBe(0n);
      expect(cents(q.ending)).toBeGreaterThanOrEqual(minimum);
      expect(borrowed % unit).toBe(0n);
      expect(before + borrowed - unit).toBeLessThan(minimum);
      loans.push({ borrowedIn: q.quarter, owed: borrowed });
      continue;
    }
    const owed = loans.reduce((total, loan) => total + loan.owed, 0n);
    if (before <= minimum || owed === 0n) expect(repaid).toBe(0n);
    expect(repaid % unit).toBe(0n);
    expect(cents(q.ending)).toBeGreaterThanOrEqual(minimum);
    // The earliest loans first, each part's own interest.
    const parts = fifoParts(loans, repaid, rate, q.quarter);
    expect(q.repayments).toEqual(parts.map(({ part }) => part));
    // One more unit would leave less than the minimum, or there is no more to repay.
    if (repaid + unit <= owed) {
      const more = fifoParts(loans, repaid + unit, rate, q.quarter);
      const interest = more.reduce((total, { interest }) => total + interest, 0n);
      expect(before - repaid - unit - interest).toBeLessThan(minimum);
    }
    for (const { loan, principal } of parts) loan.owed -= principal;
  }
}

function fifoParts(
  loans: readonly { borrowedIn: number; owed: bigint }[],
  principal: bigint,
  rate: bigint,
  quarter: number,
) {
  let left = principal;
  return loans.flatMap((loan) => {
    let taken = left;
    if (loan.owed < left) taken = loan.owed;
    left -= taken;
    if (taken === 0n) return [];
    const interest = interestOn(taken, rate, quarter - loan.borrowedIn + 1);
    const part = {
      borrowedIn: loan.borrowedIn,
      principal: decimal(taken),
      interest: decimal(interest),
    };
    return [{ loan, principal: taken, interest, part }];
  });
}

describe("MA-19 identities and financing rules", () => {
  it("hold over 500 random years", () => {
    const next = generator(47);
    const years = Array.from({ length: 500 }, () => checkYear(randomInput(next)));
    // Enough of them borrow and repay for the rules above to be tested, not skipped.
    const quarters = years.flat();
    expect(quarters.filter((q) => q.borrowed !== "0.00").length).toBeGreaterThan(100);
    expect(quarters.filter((q) => q.repayments.length > 1).length).toBeGreaterThan(10);
  });
});
