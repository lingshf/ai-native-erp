import { type CostOfCapitalClaims, costOfCapitalClaims } from "./cost-of-capital-claims.ts";
import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-56 (D1195 ②): MA-23's exact calculation. Percentages and β are whole 0.01 units, amounts
// whole cents. Each component cost is rounded once, as a hand calculation shows it; the weights
// D / (D + E) stay exact; each WACC is calculated exactly from the rounded component costs and
// rounded once. The tax shield is the exact w_d × (rd − rd_after), rounded on its own: it is not
// the difference of two shown WACCs and never uses the shown debt weight. Rounding is half away
// from zero. The claim gate is called once.

/** A valid input: percentages and β in 0.01 units, D1, P0, D and E in cents. */
export interface CostOfCapitalUnits {
  readonly riskFree: bigint;
  readonly beta: bigint;
  readonly marketReturn: bigint;
  readonly dividend: bigint;
  readonly price: bigint;
  readonly growth: bigint;
  readonly debtRate: bigint;
  readonly taxRate: bigint;
  readonly debtValue: bigint;
  readonly equityValue: bigint;
}

/** Every shown figure as a decimal string of percent (the tax shield in percentage points). */
export interface CostOfCapitalFigures {
  readonly status: "calculated";
  readonly equityCapm: string;
  readonly equityDdm: string;
  readonly afterTaxDebt: string;
  readonly debtWeight: string;
  /** 100.00 − the shown debt weight, so the two shown weights always add up to 100.00. */
  readonly equityWeight: string;
  readonly waccCapm: string;
  readonly waccDdm: string;
  readonly taxShield: string;
  readonly claims: CostOfCapitalClaims;
}

/** 100% in 0.01 units, and 100 for the 0.01 units of β. */
const WHOLE_PERCENT = 10_000n;
const HUNDRED = 100n;
const percent = (units: bigint) => fixed(units, 2);

/** Rs = Rf + β(Rm − Rf), rounded once. */
const capmCost = ({ riskFree, beta, marketReturn }: CostOfCapitalUnits) =>
  roundedUnits(riskFree * HUNDRED + beta * (marketReturn - riskFree), HUNDRED);

/** Rs = D1 / P0 + g, rounded once; before rounding it is always above g as D1 > 0. */
const ddmCost = ({ dividend, price, growth }: CostOfCapitalUnits) =>
  roundedUnits(dividend * WHOLE_PERCENT + growth * price, price);

/** rd × (1 − T), rounded once. */
const afterTaxCost = ({ debtRate, taxRate }: CostOfCapitalUnits) =>
  roundedUnits(debtRate * (WHOLE_PERCENT - taxRate), WHOLE_PERCENT);

/** w_d × debt + w_e × equity with the exact market-value weights, rounded once. */
function weighted(units: CostOfCapitalUnits, debtCost: bigint, equityCost: bigint): bigint {
  const { debtValue, equityValue } = units;
  return roundedUnits(debtValue * debtCost + equityValue * equityCost, debtValue + equityValue);
}

/** MA-23's figures and claims from a valid input. */
export function costOfCapitalFigures(units: CostOfCapitalUnits): CostOfCapitalFigures {
  const equityCapm = capmCost(units);
  const equityDdm = ddmCost(units);
  const afterTaxDebt = afterTaxCost(units);
  const total = units.debtValue + units.equityValue;
  const debtWeight = roundedUnits(units.debtValue * WHOLE_PERCENT, total);
  const taxShield = roundedUnits(units.debtValue * (units.debtRate - afterTaxDebt), total);
  return {
    status: "calculated",
    equityCapm: percent(equityCapm),
    equityDdm: percent(equityDdm),
    afterTaxDebt: percent(afterTaxDebt),
    debtWeight: percent(debtWeight),
    equityWeight: percent(WHOLE_PERCENT - debtWeight),
    waccCapm: percent(weighted(units, afterTaxDebt, equityCapm)),
    waccDdm: percent(weighted(units, afterTaxDebt, equityDdm)),
    taxShield: percent(taxShield),
    claims: costOfCapitalClaims({
      debtValue: units.debtValue,
      afterTaxDebt,
      equityCapm,
      equityDdm,
    }),
  };
}
