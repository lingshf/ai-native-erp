import { fixed, roundedUnits } from "./exact-decimal.ts";
import {
  type FundingNeedForecastClaims,
  fundingNeedForecastClaims,
} from "./funding-need-forecast-claims.ts";
import type { FundingNeedForecastUnits } from "./funding-need-forecast-fields.ts";

// FAMA-70 (D1278 ③): MA-29's percentage-of-sales calculation. Amounts are whole cents and ratios
// basis points, all BigInt. ΔA, ΔL and RE are each one exact fraction rounded once, half a cent
// away from zero (roundedUnits); the sales percentages are never rounded on their own. N and E
// are whole-cent sums of rounded rows, so N = ΔA − ΔL and E = N − F − RE always hold.

export type FundingNeedForecastRuleCode = "growth_too_large";
/** The whole-set rule is broken: its issue, without a field. */
export interface FundingNeedForecastInvalid {
  readonly status: "invalid";
  readonly issues: readonly {
    readonly path: readonly [];
    readonly code: FundingNeedForecastRuleCode;
  }[];
}

/** Every shown row in cents, in the result table's order (F is the input). */
export interface FundingNeedForecastCents {
  /** ΔS = S1 − S0, signed. */
  readonly salesChange: bigint;
  /** ΔA = A0 × ΔS / S0, signed. */
  readonly operatingAssetIncrease: bigint;
  /** ΔL = L0 × ΔS / S0, signed. */
  readonly operatingLiabilityIncrease: bigint;
  /** N = ΔA − ΔL: the increase in net operating assets, signed. */
  readonly totalFinancingNeed: bigint;
  /** RE = S1 × P × (1 − d), never negative. */
  readonly retainedEarningsIncrease: bigint;
  /** E = N − F − RE: positive must be raised, negative is a surplus. */
  readonly externalFinancing: bigint;
}

/** Every shown figure as a decimal string, and the claims. */
export type FundingNeedForecastFigures = { readonly status: "calculated" } & Readonly<
  Record<keyof FundingNeedForecastCents, string>
> & { readonly claims: FundingNeedForecastClaims };

/** Forecast sales may be at most twice base sales: the method's proportional assumption. */
export function fundingNeedForecastRuleCodes(
  units: FundingNeedForecastUnits,
): FundingNeedForecastRuleCode[] {
  return units.forecastSales > 2n * units.baseSales ? ["growth_too_large"] : [];
}

const BASIS_POINTS = 10_000n;

/** Every row of one valid input that meets the whole-set rule. */
export function fundingNeedForecastCents(
  units: FundingNeedForecastUnits,
): FundingNeedForecastCents {
  const salesChange = units.forecastSales - units.baseSales;
  const operatingAssetIncrease = roundedUnits(units.operatingAssets * salesChange, units.baseSales);
  const operatingLiabilityIncrease = roundedUnits(
    units.operatingLiabilities * salesChange,
    units.baseSales,
  );
  const retainedEarningsIncrease = roundedUnits(
    units.forecastSales * units.netProfitMargin * (BASIS_POINTS - units.payoutRatio),
    BASIS_POINTS * BASIS_POINTS,
  );
  const totalFinancingNeed = operatingAssetIncrease - operatingLiabilityIncrease;
  return {
    salesChange,
    operatingAssetIncrease,
    operatingLiabilityIncrease,
    totalFinancingNeed,
    retainedEarningsIncrease,
    externalFinancing: totalFinancingNeed - units.financialAssets - retainedEarningsIncrease,
  };
}

const yuan = (cents: bigint) => fixed(cents, 2);

/** MA-29's figures and claims from a valid input that meets the whole-set rule. */
export function fundingNeedForecastFigures(
  units: FundingNeedForecastUnits,
): FundingNeedForecastFigures {
  const cents = fundingNeedForecastCents(units);
  return {
    status: "calculated",
    salesChange: yuan(cents.salesChange),
    operatingAssetIncrease: yuan(cents.operatingAssetIncrease),
    operatingLiabilityIncrease: yuan(cents.operatingLiabilityIncrease),
    totalFinancingNeed: yuan(cents.totalFinancingNeed),
    retainedEarningsIncrease: yuan(cents.retainedEarningsIncrease),
    externalFinancing: yuan(cents.externalFinancing),
    claims: fundingNeedForecastClaims({ ...cents, financialAssets: units.financialAssets }),
  };
}
