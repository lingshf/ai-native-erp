import { fixed } from "./exact-decimal.ts";
import { allocateByLargestRemainder } from "./revenue-recognition-calc.ts";

// FAMA-43 (D1129 ③): FA-22's exact layer in whole cents (BigInt: case 9 reaches 10¹¹ cents times
// 600 months) and the shown layer, both the page's result and the interpret context's (the
// whitelist is the same). Amortisation starts in the month the asset is ready for use, straight
// line, no residual value; each year's share is FAMA-41's largest remainder over its months
// (D1126), so the years add up to the cost. An impairment re-spreads the recoverable amount over
// the months left and is never reversed.

export interface IntangibleImpairmentBasis {
  /** The year whose year-end test this is, 1 to the useful life. */
  readonly year: number;
  readonly recoverable: bigint;
}
export interface IntangibleAssetBasis {
  readonly research: bigint;
  readonly developmentExpensed: bigint;
  readonly developmentCapitalised: bigint;
  readonly lifeYears: number;
  /** The month of year 1 in which the asset is ready for use, 1–12. */
  readonly startMonth: number;
  readonly impairment: IntangibleImpairmentBasis | null;
}

const sum = (values: readonly bigint[]) => values.reduce((a, b) => a + b, 0n);

/** Year 1 has 13 − m months, the next n − 1 twelve each, and year n + 1 the m − 1 left (if any). */
export function amortisationMonths(lifeYears: number, startMonth: number): number[] {
  const months = [13 - startMonth, ...Array.from({ length: lifeYears - 1 }, () => 12)];
  return startMonth > 1 ? [...months, startMonth - 1] : months;
}

/** `total` over the years by their months; nothing to split when it is 0. */
function spread(total: bigint, months: readonly number[]): bigint[] {
  if (total === 0n) return months.map(() => 0n);
  return allocateByLargestRemainder(total, months.map(BigInt));
}

export interface IntangibleImpairmentExact {
  readonly year: number;
  readonly recoverable: bigint;
  readonly carryingBefore: bigint;
  readonly loss: bigint;
}
export interface IntangibleAssetExact {
  readonly months: readonly number[];
  readonly amortisation: readonly bigint[];
  readonly impairment: IntangibleImpairmentExact | null;
}

/** The schedule: the cost spread, then, when the test finds a loss, the recoverable amount re-spread. */
export function intangibleSchedule(basis: IntangibleAssetBasis): IntangibleAssetExact {
  const months = amortisationMonths(basis.lifeYears, basis.startMonth);
  const original = spread(basis.developmentCapitalised, months);
  const test = basis.impairment;
  if (!test) return { months, amortisation: original, impairment: null };
  const carryingBefore = basis.developmentCapitalised - sum(original.slice(0, test.year));
  const loss = test.recoverable < carryingBefore ? carryingBefore - test.recoverable : 0n;
  const impairment = { year: test.year, recoverable: test.recoverable, carryingBefore, loss };
  if (loss === 0n) return { months, amortisation: original, impairment };
  const after = spread(test.recoverable, months.slice(test.year));
  return { months, amortisation: [...original.slice(0, test.year), ...after], impairment };
}

/** One year of the table; amounts are decimal strings. */
export interface IntangibleYearFigures {
  readonly seq: number;
  readonly months: number;
  readonly amortisation: string;
  readonly impairment: string;
  readonly carryingEnd: string;
}
export interface IntangibleImpairmentFigures {
  readonly year: number;
  readonly recoverable: string;
  readonly carryingBefore: string;
  readonly loss: string;
}
/** Exactly these keys on the page; the AI context drops `status` (D1129 ④). */
export interface IntangibleAssetFigures {
  readonly status: "ok";
  readonly expensed: {
    readonly research: string;
    readonly development: string;
    readonly total: string;
  };
  readonly capitalised: string;
  readonly lifeYears: number;
  readonly startMonth: number;
  readonly years: readonly IntangibleYearFigures[];
  /** Null when no year-end test was asked for. */
  readonly impairment: IntangibleImpairmentFigures | null;
  /** Research, the expensed development, year 1's amortisation and a year 1 loss. */
  readonly firstYearExpense: string;
}

const money = (cents: bigint) => fixed(cents, 2);

function yearFigures(basis: IntangibleAssetBasis, exact: IntangibleAssetExact) {
  let carrying = basis.developmentCapitalised;
  return exact.months.map((months, i): IntangibleYearFigures => {
    const amortisation = exact.amortisation[i] ?? 0n;
    const loss = exact.impairment?.year === i + 1 ? exact.impairment.loss : 0n;
    carrying -= amortisation + loss;
    return {
      seq: i + 1,
      months,
      amortisation: money(amortisation),
      impairment: money(loss),
      carryingEnd: money(carrying),
    };
  });
}

function impairmentFigures(test: IntangibleImpairmentExact | null) {
  if (!test) return null;
  return {
    year: test.year,
    recoverable: money(test.recoverable),
    carryingBefore: money(test.carryingBefore),
    loss: money(test.loss),
  };
}

/** FA-22's figures from valid cents. */
export function intangibleAssetShown(basis: IntangibleAssetBasis): IntangibleAssetFigures {
  const exact = intangibleSchedule(basis);
  const expensed = basis.research + basis.developmentExpensed;
  const yearOneLoss = exact.impairment?.year === 1 ? exact.impairment.loss : 0n;
  return {
    status: "ok",
    expensed: {
      research: money(basis.research),
      development: money(basis.developmentExpensed),
      total: money(expensed),
    },
    capitalised: money(basis.developmentCapitalised),
    lifeYears: basis.lifeYears,
    startMonth: basis.startMonth,
    years: yearFigures(basis, exact),
    impairment: impairmentFigures(exact.impairment),
    firstYearExpense: money(expensed + (exact.amortisation[0] ?? 0n) + yearOneLoss),
  };
}
