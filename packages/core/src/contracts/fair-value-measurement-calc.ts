import { fixed } from "./exact-decimal.ts";
import {
  type FairValueMeasurementClaims,
  type FairValueMeasurementMarketAmounts,
  fairValueMeasurementClaims,
} from "./fair-value-measurement-claims.ts";
import {
  type FairValueMeasurementMarket,
  type FairValueMeasurementMarketCents,
  type FairValueMeasurementUnits,
  fairValueMeasurementOtherMarket,
} from "./fair-value-measurement-fields.ts";

// FAMA-82 (D1321 ③④): FA-40's exact layer. Amounts are whole cents, all BigInt, and nothing is
// rounded. Each market nets N = P − T − C; its price less transport is F = P − C. The market used
// is the principal market when there is one, otherwise the one with the higher net; fair value
// is its F, so transaction costs pick the market but never adjust fair value. Two whole-set rules
// come first, only for input without field issues, the first broken one reported.

export type FairValueMeasurementRuleCode = "net_not_positive" | "markets_tied";
/** A whole-set rule is broken: its issue, without a field. */
export interface FairValueMeasurementInvalid {
  readonly status: "invalid";
  readonly issues: readonly {
    readonly path: readonly [];
    readonly code: FairValueMeasurementRuleCode;
  }[];
}

/** Every shown figure as a decimal string, the market used and the claim. */
export interface FairValueMeasurementFigures {
  readonly status: "calculated";
  readonly netA: string;
  readonly netB: string;
  readonly priceLessTransportA: string;
  readonly priceLessTransportB: string;
  readonly fairValue: string;
  readonly market: FairValueMeasurementMarket;
  readonly claims: FairValueMeasurementClaims;
}

const derived = (market: FairValueMeasurementMarketCents): FairValueMeasurementMarketAmounts => ({
  net: market.price - market.transactionCost - market.transportCost,
  priceLessTransport: market.price - market.transportCost,
});

/** The first whole-set rule the input breaks: a net not above zero, then tied nets. */
export function fairValueMeasurementRuleCodes(
  units: FairValueMeasurementUnits,
): FairValueMeasurementRuleCode[] {
  const a = derived(units.markets.A);
  const b = derived(units.markets.B);
  if (a.net <= 0n || b.net <= 0n) return ["net_not_positive"];
  return units.principalMarket === "none" && a.net === b.net ? ["markets_tied"] : [];
}

/** FA-40's figures and claim from a valid input that keeps both whole-set rules. */
export function fairValueMeasurementFigures(
  units: FairValueMeasurementUnits,
): FairValueMeasurementFigures {
  const a = derived(units.markets.A);
  const b = derived(units.markets.B);
  const higherNet: FairValueMeasurementMarket = a.net > b.net ? "A" : "B";
  const market = units.principalMarket === "none" ? higherNet : units.principalMarket;
  const amounts = { A: a, B: b };
  const used = amounts[market];
  return {
    status: "calculated",
    netA: fixed(a.net, 2),
    netB: fixed(b.net, 2),
    priceLessTransportA: fixed(a.priceLessTransport, 2),
    priceLessTransportB: fixed(b.priceLessTransport, 2),
    fairValue: fixed(used.priceLessTransport, 2),
    market,
    claims: fairValueMeasurementClaims(
      units.principalMarket,
      used,
      amounts[fairValueMeasurementOtherMarket(market)],
    ),
  };
}
