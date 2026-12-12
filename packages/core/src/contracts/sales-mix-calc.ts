import { fixed, roundedUnits } from "./exact-decimal.ts";
import { type SalesMixClaims, salesMixClaims } from "./sales-mix-claims.ts";

// FAMA-53 (D1174 ②): MA-22's exact calculation. Amounts are whole cents; the mix unit counts Q
// and Q_T, each product's m·Q and the revenues Q·S stay exact ratios over W and each is rounded
// once, half away from zero, for the page. A revenue comes from the exact Q, never from the shown
// units (case 2). W ≤ 0 has no break-even or target volume. The claim gate is called once.

/** A valid input in cents and whole counts, products in the order entered. */
export interface SalesMixUnits {
  readonly products: readonly {
    readonly price: bigint;
    readonly variableCost: bigint;
    readonly mix: bigint;
  }[];
  readonly fixedCosts: bigint;
  readonly targetProfit: bigint | null;
}

/** A volume: mix units and each product's units to two places, and the revenue to the cent. */
export interface SalesMixVolume {
  readonly composite: string;
  readonly units: readonly string[];
  readonly revenue: string;
}

/** Every figure as a decimal string; the ratio is a percentage to two places. */
export interface SalesMixFigures {
  readonly status: "calculated";
  /** Each product's unit contribution p − v. */
  readonly margins: readonly string[];
  /** W, the mix unit's contribution. */
  readonly compositeMargin: string;
  /** S, the mix unit's price. */
  readonly compositePrice: string;
  /** W / S as a percentage; null when W ≤ 0. */
  readonly ratio: string | null;
  /** Null when W ≤ 0. */
  readonly breakEven: SalesMixVolume | null;
  /** Null when W ≤ 0 or no target is entered. */
  readonly target: SalesMixVolume | null;
  readonly claims: SalesMixClaims;
}

const money = (cents: bigint) => fixed(cents, 2);
/** Hundredths of a unit, and of a percent. */
const HUNDRED = 100n;

/** The volume that earns `profit` cents over F: (F + profit) / W mix units, W > 0. */
function volume(units: SalesMixUnits, w: bigint, s: bigint, profit: bigint): SalesMixVolume {
  const needed = units.fixedCosts + profit;
  const quantity = (count: bigint) => fixed(roundedUnits(count * needed * HUNDRED, w), 2);
  return {
    composite: quantity(1n),
    units: units.products.map((product) => quantity(product.mix)),
    revenue: money(roundedUnits(needed * s, w)),
  };
}

const sum = (values: readonly bigint[]) => values.reduce((total, value) => total + value, 0n);

/** MA-22's figures and claims from a valid input. */
export function salesMixFigures(units: SalesMixUnits): SalesMixFigures {
  const margins = units.products.map((product) => product.price - product.variableCost);
  const w = sum(units.products.map((product, index) => product.mix * (margins[index] ?? 0n)));
  const s = sum(units.products.map((product) => product.mix * product.price));
  const t = units.targetProfit;
  const positive = w > 0n;
  return {
    status: "calculated",
    margins: margins.map(money),
    compositeMargin: money(w),
    compositePrice: money(s),
    ratio: positive ? fixed(roundedUnits(w * HUNDRED * HUNDRED, s), 2) : null,
    breakEven: positive ? volume(units, w, s, 0n) : null,
    target: positive && t !== null ? volume(units, w, s, t) : null,
    claims: salesMixClaims({
      margins,
      compositeMargin: w,
      compositePrice: s,
      fixedCosts: units.fixedCosts,
      targetProfit: t,
    }),
  };
}
