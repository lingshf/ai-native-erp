import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { TradeDto } from "@erp/core/contracts/trade-master";
import { wholeDays } from "./trade-field-issue.ts";
import type { TradeKind } from "./trade-master-types.ts";

export const specific = {
  tradeParty: ["role", "apProfile", "arProfile", "terms", "allowedTaxCodes", "defaultDimensions"],
  tradeProduct: [
    "type",
    "expenseAccount",
    "revenueAccount",
    "inventoryAccount",
    "cogsAccount",
    "shrinkageAccount",
    "overageAccount",
    "allowedTaxCodes",
    "defaultDimensions",
  ],
  tradeProfile: ["side", "controlAccount", "advanceAccount", "cashAccount", "discountAccount"],
  tradeTerms: ["dueDays", "discountDays", "discountPercent", "allowPartialDiscount"],
  taxCode: ["mode", "rates", "deductiblePercent", "inputAccount", "outputAccount"],
} as const;
export const choices = {
  role: ["vendor", "customer", "both"],
  type: ["expense", "service", "stock"],
  side: ["AP", "AR"],
  mode: ["ordinary", "zero", "exempt"],
} as const;
export type TradeFieldName = "name" | "from" | "to" | (typeof specific)[TradeKind][number];

/** Mirrors the domain's `requiredProductAccounts` (web may not import the domain); the server stays authoritative. */
const accountsByProductType: Record<string, readonly string[]> = {
  expense: ["expenseAccount"],
  service: ["revenueAccount"],
  stock: [
    "revenueAccount",
    "inventoryAccount",
    "cogsAccount",
    "shrinkageAccount",
    "overageAccount",
  ],
};
const productAccountFields = new Set(Object.values(accountsByProductType).flat());
export const nullable = new Set([
  "apProfile",
  "arProfile",
  ...productAccountFields,
  "inputAccount",
  "outputAccount",
]);

/** A product account the chosen type does not use: hidden on the form and saved as null. */
export function isHiddenTradeField(kind: TradeKind, field: string, draft: Record<string, string>) {
  return (
    kind === "tradeProduct" &&
    productAccountFields.has(field) &&
    !accountsByProductType[draft.type]?.includes(field)
  );
}

type ChoiceValue = (typeof choices)[keyof typeof choices][number];
/** D655: a saved product never moves into or out of stock, so only compatible types are offered. */
export function fieldChoices(
  field: string,
  savedType: string | undefined,
): readonly ChoiceValue[] | null {
  if (!(field in choices)) return null;
  const options: readonly ChoiceValue[] = choices[field as keyof typeof choices];
  if (field !== "type" || savedType === undefined) return options;
  return options.filter((option) => (option === "stock") === (savedType === "stock"));
}

export function isJsonField(field: string) {
  return field === "rates" || field === "defaultDimensions";
}

export function initialTradeDraft(company: CompanyDto, kind: TradeKind, initial: TradeDto | null) {
  const value: Record<string, string> = {
    name: "",
    from: `${company.year}-01-01`,
    to: `${company.year}-12-31`,
    role: "vendor",
    type: "expense",
    side: "AP",
    mode: "ordinary",
    defaultDimensions: "{}",
    rates: "[]",
    dueDays: "30",
    discountDays: "7",
    discountPercent: "1.5",
    allowPartialDiscount: "true",
    deductiblePercent: "100",
    allowedTaxCodes: "",
  };
  for (const field of specific[kind]) value[field] ??= "";
  if (initial)
    for (const [field, item] of Object.entries(initial.data))
      value[field] =
        field === "allowedTaxCodes" && Array.isArray(item)
          ? item.join(",")
          : item !== null && typeof item === "object"
            ? JSON.stringify(item)
            : item === null
              ? ""
              : String(item);
  return value;
}

export function tradeFieldValue(field: TradeFieldName, value: string): unknown {
  return isJsonField(field)
    ? JSON.parse(value)
    : field === "allowedTaxCodes"
      ? value
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      : field === "allowPartialDiscount"
        ? value === "true"
        : field === "dueDays" || field === "discountDays"
          ? wholeDays(value)
          : nullable.has(field) && !value
            ? null
            : value;
}
