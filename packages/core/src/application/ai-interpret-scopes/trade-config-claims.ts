import type { TradeData } from "@erp/core/domain";
import type { TradeConfigContext } from "./trade-config.ts";

type Party = TradeData["tradeParty"];

/**
 * AI-31 (D1167 ③): the claims a row allows, decided here only. The demo answer, its teaching
 * principles and the Copilot instruction all phrase these values and nothing else. `null` means
 * the claim does not belong to this kind of row.
 */
export interface TradeConfigClaims {
  /** Said only for an inactive row. */
  readonly inactive: boolean;
  /** tradeParty: the posting profiles its role uses (core/src/domain/trade-master-validation.ts:18–19). */
  readonly profiles: readonly ("AP" | "AR")[];
  /** tradeParty or tradeProduct with default dimensions: the product's override the party's. */
  readonly productDimensionsWin: boolean;
  /**
   * tradeTerms (trade-settlement-allocation.ts:98–108): `none` when the rate is 0; `partial` when a
   * part settled may take it; `wholeOnly` when only a never-settled invoice cleared in full may.
   */
  readonly cashDiscount: "none" | "partial" | "wholeOnly" | null;
  /** taxCode zero or exempt: every rate is 0 (trade-master-validation.ts:61–65). */
  readonly allRatesZero: boolean;
  /** taxCode: purchase tax fully or partly deductible (domain/trade-calculation-amounts.ts:36–37). */
  readonly deductible: "full" | "partial" | null;
}

const partyProfiles = {
  vendor: ["AP"],
  customer: ["AR"],
  both: ["AP", "AR"],
} as const satisfies Record<Party["role"], readonly ("AP" | "AR")[]>;

function cashDiscount(context: TradeConfigContext): TradeConfigClaims["cashDiscount"] {
  if (context.configKind !== "tradeTerms") return null;
  if (!(Number(context.discountPercent) > 0)) return "none";
  return context.allowPartialDiscount ? "partial" : "wholeOnly";
}

function deductible(context: TradeConfigContext): TradeConfigClaims["deductible"] {
  if (context.configKind !== "taxCode") return null;
  return Number(context.deductiblePercent) < 100 ? "partial" : "full";
}

export function tradeConfigClaims(context: TradeConfigContext): TradeConfigClaims {
  const listsDimensions =
    (context.configKind === "tradeParty" || context.configKind === "tradeProduct") &&
    Object.keys(context.defaultDimensions).length + context.omittedDimensions > 0;
  return {
    inactive: !context.active,
    profiles: context.configKind === "tradeParty" ? partyProfiles[context.role] : [],
    productDimensionsWin: listsDimensions,
    cashDiscount: cashDiscount(context),
    allRatesZero: context.configKind === "taxCode" && context.mode !== "ordinary",
    deductible: deductible(context),
  };
}
