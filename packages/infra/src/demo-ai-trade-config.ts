import { type TradeConfigContext, tradeConfigClaims } from "@erp/core/application";
import type { DimensionMap } from "@erp/core/domain";
import { tradeConfigWords as words } from "./demo-ai-trade-config-words.ts";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Words = (typeof words)[DemoLanguage];
type Claims = ReturnType<typeof tradeConfigClaims>;
type Of<K extends TradeConfigContext["configKind"]> = Extract<
  TradeConfigContext,
  { configKind: K }
>;

/** Names codes while they fit this width, then counts the rest, so every answer fits D990. */
const LIST_WIDTH = 40;

const productAccountKeys = [
  "expenseAccount",
  "revenueAccount",
  "inventoryAccount",
  "cogsAccount",
  "shrinkageAccount",
  "overageAccount",
] as const;

/**
 * Names codes while they fit LIST_WIDTH, then counts the rest — those left out here plus
 * `omitted`, the ones the context never sent. A first code wider than LIST_WIDTH names none: the
 * sentence already gives the total, so every answer fits D990.
 */
function named(codes: readonly string[], w: Words, omitted = 0) {
  let count = 0;
  while (count < codes.length && codes.slice(0, count + 1).join(w.list).length <= LIST_WIDTH)
    count += 1;
  if (count === 0) return "";
  const shown = codes.slice(0, count).join(w.list);
  const rest = codes.length - count + omitted;
  return rest ? shown + w.more(rest) : shown;
}

function dimensionPairs(map: DimensionMap, w: Words) {
  return Object.entries(map).map(([key, value]) => `${key}=${value ?? w.empty}`);
}

/** The tax codes and default dimensions a party or a product lists, and their precedence claim. */
function listsText(c: Of<"tradeParty"> | Of<"tradeProduct">, claims: Claims, w: Words) {
  const taxCount = c.allowedTaxCodes.length + c.omittedTaxCodes;
  const dimensionCount = Object.keys(c.defaultDimensions).length + c.omittedDimensions;
  const pairs = dimensionPairs(c.defaultDimensions, w);
  return [
    taxCount ? w.taxCodes(taxCount, named(c.allowedTaxCodes, w, c.omittedTaxCodes)) : "",
    dimensionCount ? w.dimensions(dimensionCount, named(pairs, w, c.omittedDimensions)) : "",
    claims.productDimensionsWin ? w.productWins : "",
  ].join("");
}

function partyText(c: Of<"tradeParty">, claims: Claims, w: Words) {
  const profiles = claims.profiles.map((side) =>
    w.profile[side]((side === "AP" ? c.apProfile : c.arProfile) ?? ""),
  );
  return [
    w.party(c.code, c.name, w.role[c.role]),
    ...profiles,
    w.terms(c.terms),
    listsText(c, claims, w),
  ].join("");
}

function productText(c: Of<"tradeProduct">, claims: Claims, w: Words) {
  const accounts = productAccountKeys.flatMap((key) => {
    const code = c[key];
    return code ? [`${w.account[key]} ${code}`] : [];
  });
  return [
    w.product(c.code, c.name, w.type[c.type]),
    accounts.length ? w.accounts(accounts.join(w.list)) : "",
    listsText(c, claims, w),
  ].join("");
}

function profileText(c: Of<"tradeProfile">, w: Words) {
  const { controlAccount, advanceAccount, cashAccount, discountAccount } = c;
  return (
    w.profileRow(c.code, c.name, w.side[c.side]) +
    w.profileAccounts(controlAccount, advanceAccount, cashAccount, discountAccount)
  );
}

function termsText(c: Of<"tradeTerms">, claims: Claims, w: Words) {
  const head = w.termsRow(c.code, c.name) + w.due(c.dueDays);
  if (claims.cashDiscount === "none" || !claims.cashDiscount) return head + w.discount.none();
  const offer = w.discount.offer(c.discountDays, c.discountPercent);
  return head + offer + w.discount[claims.cashDiscount];
}

function taxText(c: Of<"taxCode">, claims: Claims, w: Words) {
  const segments = c.rates.map((rate) =>
    w.rate(w.day(rate.from), w.day(rate.to), rate.ratePercent),
  );
  const total = c.rates.length + c.omittedRates;
  const accounts =
    c.inputAccount && c.outputAccount ? w.taxAccounts(c.inputAccount, c.outputAccount) : "";
  const deductible =
    claims.deductible === "partial"
      ? w.deductible.partial(c.deductiblePercent)
      : claims.deductible === "full"
        ? w.deductible.full()
        : "";
  return [
    w.taxRow(c.code, c.name, w.mode[c.mode]),
    total ? w.rates(total, named(segments, w, c.omittedRates)) : "",
    claims.allRatesZero ? w.allZero : "",
    accounts,
    deductible,
  ].join("");
}

function ruleText(c: TradeConfigContext, claims: Claims, w: Words) {
  switch (c.configKind) {
    case "tradeParty":
      return partyText(c, claims, w);
    case "tradeProduct":
      return productText(c, claims, w);
    case "tradeProfile":
      return profileText(c, w);
    case "tradeTerms":
      return termsText(c, claims, w);
    case "taxCode":
      return taxText(c, claims, w);
  }
}

/** The teaching paragraph, chosen by the same claims: no discount wording for terms without one. */
function principlesOf(c: TradeConfigContext, claims: Claims, w: Words) {
  const { principles } = w;
  switch (c.configKind) {
    case "tradeTerms":
      return claims.cashDiscount === "none" ? principles.termsPlain : principles.termsDiscount;
    case "taxCode":
      return claims.deductible === "partial" ? principles.taxPartial : principles.taxFull;
    default:
      return principles[c.configKind];
  }
}

function script(c: TradeConfigContext, claims: Claims, w: Words) {
  const range = w.range(w.day(c.from), w.day(c.to));
  const text = [w.intro, ruleText(c, claims, w), range, claims.inactive ? w.inactive : ""];
  return { text: text.join("").trim(), principles: principlesOf(c, claims, w) };
}

export function demoTradeConfig(context: TradeConfigContext): Script {
  const claims = tradeConfigClaims(context);
  return { zh: script(context, claims, words.zh), en: script(context, claims, words.en) };
}
