import { type ContractCostsClaims, contractCostsClaims } from "./contract-costs-claims.ts";
import type { ContractCostsUnits } from "./contract-costs-fields.ts";
import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-96 (D1361): FA-47's exact layer. Amounts are whole cents and months whole, all BigInt.
// Every figure is kept in one unit, a cent divided by the amortisation period (T ≥ 1 by the field
// rules), so each month's amortisation and each carrying amount is exact; each shown value is
// rounded once, half away from zero, so a column may differ from its subtotal or total by 0.01.
// One whole-set rule comes first, only for input without field issues.

/** A period of at most this many months expenses the incremental cost as incurred (PO rule 2). */
export const CONTRACT_COSTS_EXPEDIENT_MONTHS = 12n;

export type ContractCostsRuleCode = "elapsed_exceeds_period";
/** The whole-set rule is broken: its issue, without a field. */
export interface ContractCostsInvalid {
  readonly status: "invalid";
  readonly issues: readonly {
    readonly path: readonly [];
    readonly code: ContractCostsRuleCode;
  }[];
}

/** The two tables' 18 figures as decimal strings (only `difference` may be negative). */
export interface ContractCostsFigures {
  readonly status: "calculated";
  /** A1 + A2. */
  readonly costsIncurredToObtain: string;
  /** P1 + P2. */
  readonly costsIncurredToFulfil: string;
  /** A2, plus A1 under the expedient. */
  readonly expensedToObtain: string;
  /** P2. */
  readonly expensedToFulfil: string;
  /** A1 unless the expedient applies. */
  readonly assetToObtain: string;
  /** P1. */
  readonly assetToFulfil: string;
  readonly monthlyToObtain: string;
  readonly monthlyToFulfil: string;
  /** Asset × m ÷ T. */
  readonly amortisedToObtain: string;
  readonly amortisedToFulfil: string;
  /** Asset × (T − m) ÷ T. */
  readonly carryingToObtain: string;
  readonly carryingToFulfil: string;
  readonly carryingTotal: string;
  /** R, echoed in table 2. */
  readonly considerationLeft: string;
  /** E, echoed in table 2. */
  readonly costsToComeShown: string;
  /** R − E. */
  readonly difference: string;
  /** max(0, carrying total − max(0, R − E)). */
  readonly impairmentLoss: string;
  readonly carryingAfter: string;
  readonly claims: ContractCostsClaims;
}

/** The whole-set rule: no more months amortised than the period has. */
export function contractCostsRuleCodes(units: ContractCostsUnits): ContractCostsRuleCode[] {
  return units.elapsedMonths > units.amortisationMonths ? ["elapsed_exceeds_period"] : [];
}

const larger = (a: bigint, b: bigint) => (a > b ? a : b);

/** One column (to obtain, or to fulfil), exact in cents ÷ T. */
function exactColumn(incurred: bigint, asset: bigint, units: ContractCostsUnits) {
  const period = units.amortisationMonths;
  return {
    incurred: incurred * period,
    expensed: (incurred - asset) * period,
    asset: asset * period,
    monthly: asset,
    amortised: asset * units.elapsedMonths,
    carrying: asset * (period - units.elapsedMonths),
  };
}

/** The impairment test on both carrying amounts together, exact in cents ÷ T. */
function exactTest(carryingTotal: bigint, units: ContractCostsUnits) {
  const period = units.amortisationMonths;
  const difference = (units.remainingConsideration - units.costsToCome) * period;
  const impairmentLoss = larger(0n, carryingTotal - larger(0n, difference));
  return { difference, impairmentLoss, carryingAfter: carryingTotal - impairmentLoss };
}

/** FA-47's figures and claims from a valid input that keeps the whole-set rule. */
export function contractCostsFigures(units: ContractCostsUnits): ContractCostsFigures {
  const period = units.amortisationMonths;
  const cents = (amount: bigint) => fixed(roundedUnits(amount, period), 2);
  const expensedAsIncurred = period <= CONTRACT_COSTS_EXPEDIENT_MONTHS;
  const obtain = exactColumn(
    units.incrementalCost + units.otherAcquisitionCost,
    expensedAsIncurred ? 0n : units.incrementalCost,
    units,
  );
  const fulfil = exactColumn(
    units.qualifyingFulfilmentCost + units.otherFulfilmentCost,
    units.qualifyingFulfilmentCost,
    units,
  );
  const carryingTotal = obtain.carrying + fulfil.carrying;
  const test = exactTest(carryingTotal, units);
  return {
    status: "calculated",
    costsIncurredToObtain: cents(obtain.incurred),
    costsIncurredToFulfil: cents(fulfil.incurred),
    expensedToObtain: cents(obtain.expensed),
    expensedToFulfil: cents(fulfil.expensed),
    assetToObtain: cents(obtain.asset),
    assetToFulfil: cents(fulfil.asset),
    monthlyToObtain: cents(obtain.monthly),
    monthlyToFulfil: cents(fulfil.monthly),
    amortisedToObtain: cents(obtain.amortised),
    amortisedToFulfil: cents(fulfil.amortised),
    carryingToObtain: cents(obtain.carrying),
    carryingToFulfil: cents(fulfil.carrying),
    carryingTotal: cents(carryingTotal),
    considerationLeft: fixed(units.remainingConsideration, 2),
    costsToComeShown: fixed(units.costsToCome, 2),
    difference: cents(test.difference),
    impairmentLoss: cents(test.impairmentLoss),
    carryingAfter: cents(test.carryingAfter),
    claims: contractCostsClaims({
      expensedAsIncurred,
      carryingTotal,
      impairmentLoss: test.impairmentLoss,
    }),
  };
}
