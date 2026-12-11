import {
  type BorrowingCostsClaims,
  type BorrowingCostsExact,
  borrowingCostsClaims,
  type ExactRatio,
  SUSPENSION_MONTHS,
} from "./borrowing-costs-claims.ts";
import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-50 (D1149 ②): FA-25's exact calculation. Amounts are whole cents and rates whole
// hundredths of a percent (10,000 is 100%); months are 1 to 12 and expenditure is paid at the
// start of its month. Each figure is rounded once, half away from zero; the totals add the shown
// figures. The exact facts stay here: the claim gate is called once and only its enums leave.

const HUNDRED_PERCENT = 10_000n;
const YEAR_MONTHS = 12n;

/** A valid input in whole units. */
export interface BorrowingCostsUnits {
  readonly start: number;
  readonly end: number;
  readonly interruption: {
    readonly from: number;
    readonly to: number;
    readonly abnormal: boolean;
  } | null;
  readonly specific: {
    readonly principal: bigint;
    readonly rate: bigint;
    /** A month's yield on idle funds. */
    readonly idleYield: bigint;
  };
  readonly general: readonly { readonly principal: bigint; readonly rate: bigint }[];
  readonly expenditures: readonly { readonly month: number; readonly amount: bigint }[];
}

/** Every amount as a two-place decimal string; the page shows all of it. */
export interface BorrowingCostsFigures {
  readonly status: "calculated";
  /** k, the months capitalised; `suspendedMonths` are the ones an interruption removed. */
  readonly capitalisedMonths: number;
  readonly suspendedMonths: readonly number[];
  readonly claims: BorrowingCostsClaims;
  /** Is, the specific borrowing's interest for the year, and Ic, its capitalisation period's. */
  readonly specificInterest: string;
  readonly periodInterest: string;
  readonly idleIncome: string;
  readonly specificCapitalised: string;
  readonly specificExpensed: string;
  /** Ig; the capitalisation rate as a percentage with four places, null without general rows. */
  readonly generalInterest: string;
  readonly capitalisationRate: string | null;
  readonly weightedExcess: string;
  readonly generalCapitalised: string;
  readonly generalExpensed: string;
  readonly totalCapitalised: string;
  readonly totalExpensed: string;
}

/** The months an abnormal interruption of more than three months suspends. */
function suspendedMonths({ interruption }: BorrowingCostsUnits): number[] {
  if (!interruption?.abnormal) return [];
  const { from, to } = interruption;
  if (to - from + 1 <= SUSPENSION_MONTHS) return [];
  return Array.from({ length: to - from + 1 }, (_, index) => from + index);
}

/** Each capitalised month's cumulative expenditure, including that month's. */
function capitalisedBalances(units: BorrowingCostsUnits, suspended: readonly number[]) {
  const balances: bigint[] = [];
  let cumulative = 0n;
  for (let month = 1; month <= units.end; month += 1) {
    for (const row of units.expenditures) if (row.month === month) cumulative += row.amount;
    if (month >= units.start && !suspended.includes(month)) balances.push(cumulative);
  }
  return balances;
}

/** The idle and excess funds summed over the capitalised months, in cent-months. */
function fundsOver(balances: readonly bigint[], principal: bigint) {
  let idle = 0n;
  let excess = 0n;
  for (const cumulative of balances) {
    if (cumulative < principal) idle += principal - cumulative;
    else excess += cumulative - principal;
  }
  return { idle, excess };
}

/** Is, Ic and Y in cents for k capitalised months. */
function specificFigures(units: BorrowingCostsUnits, months: number, idleFunds: bigint) {
  const { principal, rate, idleYield } = units.specific;
  const yearly = principal * rate;
  return {
    interest: roundedUnits(yearly, HUNDRED_PERCENT),
    period: roundedUnits(yearly * BigInt(months), HUNDRED_PERCENT * YEAR_MONTHS),
    idle: roundedUnits(idleFunds * idleYield, HUNDRED_PERCENT),
  };
}

/** Ig* and A as exact ratios of cents, and the rate's text; without rows both are 0. */
function generalExact(units: BorrowingCostsUnits, excessFunds: bigint) {
  const principals = units.general.reduce((sum, row) => sum + row.principal, 0n);
  const weighted = units.general.reduce((sum, row) => sum + row.principal * row.rate, 0n);
  const interest: ExactRatio = { numerator: weighted, denominator: HUNDRED_PERCENT };
  if (principals === 0n) return { interest, allowance: interest, rate: null };
  const allowance: ExactRatio = {
    numerator: excessFunds * weighted,
    denominator: YEAR_MONTHS * principals * HUNDRED_PERCENT,
  };
  return { interest, allowance, rate: fixed(roundedUnits(weighted * 100n, principals), 4) };
}

/** round(min(A, Ig*)): the comparison is exact, so the rounding happens once. */
function generalCapitalised({ interest, allowance }: ReturnType<typeof generalExact>) {
  const allowanceLower =
    allowance.numerator * interest.denominator <= interest.numerator * allowance.denominator;
  const lower = allowanceLower ? allowance : interest;
  return roundedUnits(lower.numerator, lower.denominator);
}

/** Everything the calculation knows, before any of it is rounded for the page. */
function exactCalculation(units: BorrowingCostsUnits) {
  const suspended = suspendedMonths(units);
  const balances = capitalisedBalances(units, suspended);
  const funds = fundsOver(balances, units.specific.principal);
  const general = generalExact(units, funds.excess);
  const { interruption, specific } = units;
  const exact: BorrowingCostsExact = {
    interruption: interruption && {
      months: interruption.to - interruption.from + 1,
      abnormal: interruption.abnormal,
    },
    capitalisedMonths: balances.length,
    specificPrincipal: specific.principal,
    specificRate: specific.rate,
    idleYield: specific.idleYield,
    idleFunds: funds.idle,
    excessFunds: funds.excess,
    generalRows: units.general.length,
    generalInterest: general.interest,
    generalAllowance: general.allowance,
  };
  return { exact, suspended, funds, general };
}

/** FA-25's figures and claims from a valid input. */
export function borrowingCostsFigures(units: BorrowingCostsUnits): BorrowingCostsFigures {
  const { exact, suspended, funds, general } = exactCalculation(units);
  const specific = specificFigures(units, exact.capitalisedMonths, funds.idle);
  const specificCapitalised = specific.period - specific.idle;
  const specificExpensed = specific.interest - specific.period;
  const generalInterest = roundedUnits(general.interest.numerator, general.interest.denominator);
  const capitalised = generalCapitalised(general);
  const money = (cents: bigint) => fixed(cents, 2);
  return {
    status: "calculated",
    capitalisedMonths: exact.capitalisedMonths,
    suspendedMonths: suspended,
    claims: borrowingCostsClaims(exact),
    specificInterest: money(specific.interest),
    periodInterest: money(specific.period),
    idleIncome: money(specific.idle),
    specificCapitalised: money(specificCapitalised),
    specificExpensed: money(specificExpensed),
    generalInterest: money(generalInterest),
    capitalisationRate: general.rate,
    weightedExcess: money(roundedUnits(funds.excess, YEAR_MONTHS)),
    generalCapitalised: money(capitalised),
    generalExpensed: money(generalInterest - capitalised),
    totalCapitalised: money(specificCapitalised + capitalised),
    totalExpensed: money(specificExpensed + generalInterest - capitalised),
  };
}
