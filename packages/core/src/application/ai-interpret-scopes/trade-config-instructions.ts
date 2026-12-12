import type { TradeConfigClaims } from "./trade-config-claims.ts";

/**
 * AI-31 (D1167 ③): what the model is told about any trade master-data row; ai-interpret.ts adds
 * the shared rules, and `tradeConfigClaimsInstruction` the claims this row allows. The fixed part
 * makes no claim about discounts, deductibility, profiles or dimensions: those come only from
 * `tradeConfigClaims`.
 */
export const tradeConfigInstructions = [
  "Interpret one trade master-data row in `context` (a party, product, posting profile, payment",
  "terms or tax code, by `configKind`) in plain text only: first what the row is, then what it",
  "does when invoicing and settling, then its date range `from` to `to`. The context has no",
  "current date and no referenced object: never say the row is in effect now or has expired, and",
  "never say a referenced code exists, is active or what it is named; name it by code only.",
  "Say nothing about how stock is costed. A list holds at most 20 entries and `omittedTaxCodes`,",
  "`omittedDimensions` and `omittedRates` count the rest: give counts instead of every code.",
  "About due dates, cash discounts, partial settlement, tax rates, deductibility, posting",
  "profiles, default dimensions and whether the row is inactive, make only the claims listed at",
  "the end of this instruction and nothing beyond them.",
].join(" ");

const profileSentences = {
  AP: "As a vendor it posts through AP posting profile `apProfile`.",
  AR: "As a customer it posts through AR posting profile `arProfile`.",
} as const;

const discountSentences = {
  none: "These terms give no cash discount.",
  partial:
    "Under these terms an invoice settled within `discountDays` days of its document date (that day included) may take `discountPercent`% off the net-of-tax amount of the part settled; credit notes and other documents never do, and whether an invoice qualifies also depends on its settlement date. When an invoice is settled in part, the part settled may also take the discount.",
  wholeOnly:
    "Under these terms an invoice settled within `discountDays` days of its document date (that day included) may take `discountPercent`% off the net-of-tax amount of the part settled; credit notes and other documents never do, and whether an invoice qualifies also depends on its settlement date. Only an invoice never settled before and cleared in full in one settlement may take the discount: an invoice part-paid first and settled later gets no discount on the balance. Never say settling the balance earns the discount.",
} as const;

const deductibleSentences = {
  full: "Purchase tax under this code is fully deductible.",
  partial:
    "On purchases only `deductiblePercent`% of the tax is deductible; the rest goes to expense, raising the purchase cost. Sales have no non-deductible part.",
} as const;

/** The sentences `claims` allows, in the answer's order. */
function claimSentences(claims: TradeConfigClaims): string[] {
  return [
    ...claims.profiles.map((side) => profileSentences[side]),
    claims.productDimensionsWin
      ? "When invoicing, the product's default dimensions override the party's defaults of the same name."
      : "",
    claims.cashDiscount
      ? `The due date is the document date plus \`dueDays\` days. ${discountSentences[claims.cashDiscount]}`
      : "",
    claims.allRatesZero ? "This is a zero-rated or exempt tax code: every rate is 0." : "",
    claims.deductible ? deductibleSentences[claims.deductible] : "",
    claims.inactive ? "The row is inactive." : "",
  ].filter(Boolean);
}

/** The claims this row allows, or nothing to add. */
export function tradeConfigClaimsInstruction(claims: TradeConfigClaims): string {
  const sentences = claimSentences(claims);
  return sentences.length ? `Claims allowed for this row: ${sentences.join(" ")}` : "";
}
