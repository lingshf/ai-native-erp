import type { CapitalBudgetInputs } from "./capital-budgeting.ts";
import {
  discounted,
  npvNumerator,
  percentRate,
  scaled,
  sum,
  type Discounted,
  type ExactRate,
} from "./capital-budgeting-exact.ts";
import { fixed, roundedUnits } from "./exact-decimal.ts";
import { internalRateOfReturn, type CapitalBudgetIrr } from "./capital-budgeting-irr.ts";

// FAMA-13 (D904 ①): the display layer of MA-6. Every value below is its exact value rounded once:
// money to two places, the profitability index to four, discount factors to six, paybacks to two.
// A row's present value and its cumulative present value are each rounded on their own, so the
// shown present values may not add up to the shown total; the last cumulative is the NPV.
export interface CapitalBudgetYear {
  readonly year: number;
  readonly cashFlow: string;
  readonly discountFactor: string;
  readonly presentValue: string;
  readonly cumulativeCashFlow: string;
  readonly cumulativePresentValue: string;
}
export interface CapitalBudgetFigures {
  readonly status: "result";
  readonly years: readonly CapitalBudgetYear[];
  readonly presentValueTotal: string;
  readonly npv: string;
  readonly profitabilityIndex: string;
  /** Years to recover the investment; null when it is never recovered. */
  readonly payback: string | null;
  readonly discountedPayback: string | null;
  readonly irr: CapitalBudgetIrr;
}
export type { CapitalBudgetIrr, CapitalBudgetIrrReason } from "./capital-budgeting-irr.ts";

const money = (numerator: bigint, denominator: bigint) =>
  fixed(roundedUnits(numerator, denominator), 2);

/** Running totals from `start`: totals[t − 1] is the start plus the first t amounts. */
function running(start: bigint, amounts: readonly bigint[]): bigint[] {
  let total = start;
  return amounts.map((amount) => {
    total += amount;
    return total;
  });
}

/**
 * The years before the running total first reaches 0, plus what was still unrecovered ÷ that
 * year's amount; null when it never does. `start` and the amounts share one denominator.
 */
function payback(start: bigint, amounts: readonly bigint[]): string | null {
  const totals = running(start, amounts);
  const year = totals.findIndex((total) => total >= 0n);
  if (year < 0) return null;
  const unrecovered = -(year === 0 ? start : (totals[year - 1] ?? 0n));
  const amount = amounts[year] ?? 1n;
  return fixed(roundedUnits((BigInt(year) * amount + unrecovered) * 100n, amount), 2);
}

/** 1 ÷ (1 + r)ᵗ for each year, to six places. */
function discountFactors(years: number, rate: ExactRate): string[] {
  const growth = rate.denominator + rate.numerator;
  return Array.from({ length: years }, (_, index) => {
    const power = BigInt(index + 1);
    return fixed(roundedUnits(rate.denominator ** power * 1_000_000n, growth ** power), 6);
  });
}

function yearRows(
  investment: bigint,
  flows: readonly bigint[],
  rate: ExactRate,
  present: Discounted,
) {
  const { numerators, denominator } = present;
  const factors = discountFactors(flows.length, rate);
  const cash = running(-investment, flows);
  const value = running(-investment * denominator, numerators);
  return flows.map(
    (flow, index): CapitalBudgetYear => ({
      year: index + 1,
      cashFlow: fixed(flow, 2),
      discountFactor: factors[index] ?? "",
      presentValue: money(numerators[index] ?? 0n, denominator),
      cumulativeCashFlow: fixed(cash[index] ?? 0n, 2),
      cumulativePresentValue: money(value[index] ?? 0n, denominator),
    }),
  );
}

/** The table and the five measures for inputs that already pass `capitalBudgetIssues`. */
export function capitalBudgetFigures(inputs: CapitalBudgetInputs): CapitalBudgetFigures {
  const investment = scaled(inputs.initialInvestment, 2);
  const flows = inputs.cashFlows.map((flow) => scaled(flow, 2));
  const rate = percentRate(inputs.discountRate);
  const present = discounted(flows, rate);
  const total = sum(present.numerators);
  return {
    status: "result",
    years: yearRows(investment, flows, rate, present),
    presentValueTotal: money(total, present.denominator),
    npv: money(npvNumerator(investment, present), present.denominator),
    profitabilityIndex: fixed(roundedUnits(total * 10_000n, present.denominator * investment), 4),
    payback: payback(-investment, flows),
    discountedPayback: payback(-investment * present.denominator, present.numerators),
    irr: internalRateOfReturn(investment, flows),
  };
}

/**
 * The exact net present value, in currency units, at a percentage given as text with any number
 * of places (17.225 for 17.225%): numerator ÷ denominator, the denominator always positive. For
 * tests and teaching only; the inputs must already pass `capitalBudgetIssues`.
 */
export function npvExact(
  inputs: CapitalBudgetInputs,
  ratePercent: string,
): { readonly numerator: bigint; readonly denominator: bigint } {
  const investment = scaled(inputs.initialInvestment, 2);
  const present = discounted(
    inputs.cashFlows.map((flow) => scaled(flow, 2)),
    percentRate(ratePercent),
  );
  return { numerator: npvNumerator(investment, present), denominator: present.denominator * 100n };
}
