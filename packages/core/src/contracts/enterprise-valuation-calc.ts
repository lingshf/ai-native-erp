import {
  type EnterpriseValuationClaims,
  enterpriseValuationClaims,
} from "./enterprise-valuation-claims.ts";
import type { EnterpriseValuationUnits } from "./enterprise-valuation-fields.ts";
import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-73 (D1299 ④): MA-32's entity discounted cash flow — three forecast years and a
// perpetual-growth terminal value at the end of year 3, valued at the start of year 1. Amounts
// are whole cents, rates basis points (R = 10,000), all BigInt. Each year's present value is
// rounded once; PVTV comes from the exact terminal value and is rounded once, never from the
// rounded TV (as D1285 ③ and D1290 ④). PVF, E and Q are sums and differences of rounded rows,
// so the table adds up. Rounding is half a cent away from zero (roundedUnits).

export type EnterpriseValuationRuleCode = "growth_not_below_wacc";
/** The whole-set rule is broken: its issue, without a field. */
export interface EnterpriseValuationInvalid {
  readonly status: "invalid";
  readonly issues: readonly {
    readonly path: readonly [];
    readonly code: EnterpriseValuationRuleCode;
  }[];
}

/** Every calculated row in cents, in the result table's order (ND is the input). */
export interface EnterpriseValuationCents {
  readonly presentValue1: bigint;
  readonly presentValue2: bigint;
  readonly presentValue3: bigint;
  /** PVF = PV1 + PV2 + PV3. */
  readonly forecastPresentValue: bigint;
  /** TV = F3 × (1 + g) / (w − g). */
  readonly terminalValue: bigint;
  /** PVTV = TV / (1 + w)³ from the exact TV. */
  readonly terminalPresentValue: bigint;
  /** E = PVF + PVTV. */
  readonly entityValue: bigint;
  /** Q = E − ND, signed. */
  readonly equityValue: bigint;
}

/** Every calculated figure as a decimal string, and the claims. */
export type EnterpriseValuationFigures = { readonly status: "calculated" } & Readonly<
  Record<keyof EnterpriseValuationCents, string>
> & { readonly claims: EnterpriseValuationClaims };

/** The perpetual-growth model applies only when the cost of capital is above the growth rate. */
export function enterpriseValuationRuleCodes(
  units: EnterpriseValuationUnits,
): EnterpriseValuationRuleCode[] {
  return units.wacc <= units.growthRate ? ["growth_not_below_wacc"] : [];
}

const R = 10_000n;

/** Every row of one valid input that meets the whole-set rule. */
export function enterpriseValuationCents(
  units: EnterpriseValuationUnits,
): EnterpriseValuationCents {
  const factor = R + units.wacc;
  const discount = (amount: bigint, year: bigint) =>
    roundedUnits(amount * R ** year, factor ** year);
  const presentValue1 = discount(units.fcf1, 1n);
  const presentValue2 = discount(units.fcf2, 2n);
  const presentValue3 = discount(units.fcf3, 3n);
  const exactTerminal = units.fcf3 * (R + units.growthRate);
  const spread = units.wacc - units.growthRate;
  const forecastPresentValue = presentValue1 + presentValue2 + presentValue3;
  const terminalPresentValue = roundedUnits(exactTerminal * R ** 3n, spread * factor ** 3n);
  const entityValue = forecastPresentValue + terminalPresentValue;
  return {
    presentValue1,
    presentValue2,
    presentValue3,
    forecastPresentValue,
    terminalValue: roundedUnits(exactTerminal, spread),
    terminalPresentValue,
    entityValue,
    equityValue: entityValue - units.netDebt,
  };
}

/** MA-32's figures and claims from a valid input that meets the whole-set rule. */
export function enterpriseValuationFigures(
  units: EnterpriseValuationUnits,
): EnterpriseValuationFigures {
  const cents = enterpriseValuationCents(units);
  const texts = Object.fromEntries(
    Object.entries(cents).map(([key, value]) => [key, fixed(value, 2)]),
  ) as Record<keyof EnterpriseValuationCents, string>;
  return { status: "calculated", ...texts, claims: enterpriseValuationClaims(cents) };
}
