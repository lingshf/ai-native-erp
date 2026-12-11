import { fixed, roundedUnits } from "./exact-decimal.ts";
import type { TransferPricingInputs } from "./transfer-pricing.ts";

// FAMA-27 (D1017): MA-14's exact layer. Prices are in cents and the markup in hundredths of a
// percent, all whole numbers; every price and profit change is a fraction of two BigInts and every
// decision compares fractions exactly. Only the shown layer rounds, each value on its own.

/** An exact fraction of cents; the denominator is always positive. */
export interface Ratio {
  readonly n: bigint;
  readonly d: bigint;
}
const ratio = (n: bigint, d: bigint): Ratio => ({ n, d });

/**
 * A well-formed amount of at most two places as whole hundredths; integers too. A shown figure's
 * sign carries through ("-12.30" is -1230n).
 */
export function hundredths(value: string): bigint {
  const [integer = "0", fraction = ""] = value.split(".");
  return BigInt(integer + fraction.padEnd(2, "0"));
}
const RATE_SCALE = 10000n;

/** −1, 0 or 1 as `a` is below, equal to or above `b`; both denominators are positive. */
export function compareRatio(a: Ratio, b: Ratio): -1 | 0 | 1 {
  const left = a.n * b.d;
  const right = b.n * a.d;
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

export type ProfitEffect = "gain" | "zero" | "loss";
const effectOf = ({ n }: Ratio): ProfitEffect => {
  if (n === 0n) return "zero";
  return n > 0n ? "gain" : "loss";
};

export type TransferPricingMethod = "market" | "costPlus" | "negotiated";
export const transferPricingMethods = [
  "market",
  "costPlus",
  "negotiated",
] as const satisfies readonly TransferPricingMethod[];

export interface ExactTransferRange {
  readonly displacedUnits: bigint;
  readonly opportunityCostPerUnit: Ratio;
  readonly minimumPrice: Ratio;
  readonly maximumPrice: Ratio;
  readonly exists: boolean;
  readonly companyGain: Ratio;
}
export interface ExactTransferMethod {
  readonly price: Ratio;
  readonly sellerGain: Ratio;
  readonly buyerGain: Ratio;
  /** The price against the minimum and the maximum, exactly: the page's wording reads these. */
  readonly versusMinimum: -1 | 0 | 1;
  readonly versusMaximum: -1 | 0 | 1;
  readonly sellerAccepts: boolean;
  readonly buyerAccepts: boolean;
  readonly transfers: boolean;
  readonly goalConflict: boolean;
}
export interface ExactTransferPricing {
  readonly range: ExactTransferRange;
  readonly market: ExactTransferMethod;
  readonly costPlus: ExactTransferMethod;
  /** The middle of the range; null when no price suits both divisions. */
  readonly negotiated: ExactTransferMethod | null;
}

/** The whole numbers the calculation starts from: units, and cents or hundredths of a percent. */
interface Whole {
  readonly quantity: bigint;
  readonly buyerPrice: bigint;
  /** What the transfer costs the seller in cents: its variable cost and lost contribution. */
  readonly outlay: bigint;
}

/** The seller's lowest and the buyer's highest acceptable price, and the company's gain. */
function rangeOf(inputs: TransferPricingInputs): { range: ExactTransferRange; whole: Whole } {
  const quantity = BigInt(inputs.quantity);
  const idle = BigInt(inputs.idleCapacity);
  const market = hundredths(inputs.marketPrice);
  const variable = hundredths(inputs.variableCost);
  const buyerPrice = hundredths(inputs.buyerOutsidePrice);
  const displacedUnits = quantity > idle ? quantity - idle : 0n;
  const lostContribution = market > variable ? (market - variable) * displacedUnits : 0n;
  const outlay = quantity * variable + lostContribution;
  const minimumPrice = ratio(outlay, quantity);
  const maximumPrice = ratio(buyerPrice, 1n);
  const range = {
    displacedUnits,
    opportunityCostPerUnit: ratio(lostContribution, quantity),
    minimumPrice,
    maximumPrice,
    exists: compareRatio(minimumPrice, maximumPrice) <= 0,
    companyGain: ratio(quantity * buyerPrice - outlay, 1n),
  };
  return { range, whole: { quantity, buyerPrice, outlay } };
}

/** One price: each division's profit change, whether each accepts, and goal congruence. */
function methodOf(price: Ratio, range: ExactTransferRange, whole: Whole): ExactTransferMethod {
  const { quantity, buyerPrice, outlay } = whole;
  const versusMinimum = compareRatio(price, range.minimumPrice);
  const versusMaximum = compareRatio(price, range.maximumPrice);
  const sellerAccepts = versusMinimum >= 0;
  const buyerAccepts = versusMaximum <= 0;
  const transfers = sellerAccepts && buyerAccepts;
  const company = range.companyGain.n;
  return {
    price,
    sellerGain: ratio(quantity * price.n - outlay * price.d, price.d),
    buyerGain: ratio(quantity * (buyerPrice * price.d - price.n), price.d),
    versusMinimum,
    versusMaximum,
    sellerAccepts,
    buyerAccepts,
    transfers,
    goalConflict: (company > 0n && !transfers) || (company < 0n && transfers),
  };
}

/** The exact figures of well-formed inputs. */
export function exactTransferPricing(inputs: TransferPricingInputs): ExactTransferPricing {
  const { range, whole } = rangeOf(inputs);
  const fullCost = hundredths(inputs.variableCost) + hundredths(inputs.fixedCostPerUnit);
  const markup = RATE_SCALE + hundredths(inputs.markupRate);
  const { minimumPrice: low, maximumPrice: high } = range;
  const middle = ratio(low.n * high.d + high.n * low.d, 2n * low.d * high.d);
  return {
    range,
    market: methodOf(ratio(hundredths(inputs.marketPrice), 1n), range, whole),
    costPlus: methodOf(ratio(fullCost * markup, RATE_SCALE), range, whole),
    negotiated: range.exists ? methodOf(middle, range, whole) : null,
  };
}

/** Cents as money with two places, half away from zero; zero never shows a minus sign. */
const money = ({ n, d }: Ratio) => fixed(roundedUnits(n, d), 2);

/** Keys and order as D1017's result JSON; every value rounds from its own exact value. */
export interface TransferRangeFigures {
  readonly displacedUnits: string;
  readonly opportunityCostPerUnit: string;
  readonly minimumPrice: string;
  readonly maximumPrice: string;
  readonly exists: boolean;
  readonly companyGain: string;
  readonly companyEffect: ProfitEffect;
}
export interface TransferMethodFigures {
  readonly price: string;
  readonly sellerGain: string;
  readonly sellerEffect: ProfitEffect;
  readonly buyerGain: string;
  readonly buyerEffect: ProfitEffect;
  readonly sellerAccepts: boolean;
  readonly buyerAccepts: boolean;
  readonly transfers: boolean;
  readonly goalConflict: boolean;
}
export interface TransferPricingFigures {
  /** Never present: D1017's result has no status key, but the union still narrows on it. */
  readonly status?: never;
  readonly range: TransferRangeFigures;
  readonly market: TransferMethodFigures;
  readonly costPlus: TransferMethodFigures;
  readonly negotiated: TransferMethodFigures | null;
}

function shownMethod(method: ExactTransferMethod): TransferMethodFigures {
  return {
    price: money(method.price),
    sellerGain: money(method.sellerGain),
    sellerEffect: effectOf(method.sellerGain),
    buyerGain: money(method.buyerGain),
    buyerEffect: effectOf(method.buyerGain),
    sellerAccepts: method.sellerAccepts,
    buyerAccepts: method.buyerAccepts,
    transfers: method.transfers,
    goalConflict: method.goalConflict,
  };
}

export function transferPricingFigures(inputs: TransferPricingInputs): TransferPricingFigures {
  const { range, market, costPlus, negotiated } = exactTransferPricing(inputs);
  return {
    range: {
      displacedUnits: String(range.displacedUnits),
      opportunityCostPerUnit: money(range.opportunityCostPerUnit),
      minimumPrice: money(range.minimumPrice),
      maximumPrice: money(range.maximumPrice),
      exists: range.exists,
      companyGain: money(range.companyGain),
      companyEffect: effectOf(range.companyGain),
    },
    market: shownMethod(market),
    costPlus: shownMethod(costPlus),
    negotiated: negotiated && shownMethod(negotiated),
  };
}
