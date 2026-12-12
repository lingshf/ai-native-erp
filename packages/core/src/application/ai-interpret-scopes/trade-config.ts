import {
  type DimensionMap,
  DomainError,
  type TradeConfig,
  type TradeData,
  type TradeKind,
  type TradeTaxRate,
} from "@erp/core/domain";
import type { MasterDataRepository } from "../master-data.ts";
import { required } from "../trade-item-detail.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";
import { tradeConfigClaims } from "./trade-config-claims.ts";
import { tradeConfigClaimsInstruction } from "./trade-config-instructions.ts";

/** AI-31 (D1167 ②): at most this many tax codes, default dimensions and tax rates each are sent. */
export const TRADE_CONFIG_MAX_LISTED = 20;

const tradeKinds: readonly string[] = [
  "tradeParty",
  "tradeProduct",
  "tradeProfile",
  "tradeTerms",
  "taxCode",
] satisfies readonly TradeKind[];

/** The capped lists of a party or a product; the `omitted…` counts say how many were left out. */
interface ListedCodes {
  readonly allowedTaxCodes: readonly string[];
  readonly omittedTaxCodes: number;
  readonly defaultDimensions: DimensionMap;
  readonly omittedDimensions: number;
}
type Party = TradeData["tradeParty"];
type Product = TradeData["tradeProduct"];
type Profile = TradeData["tradeProfile"];
type Terms = TradeData["tradeTerms"];
type Tax = TradeData["taxCode"];

/**
 * AI-31 `tradeConfig` (D1167 ②): the only keys sent — the row's own rule. Referenced profiles,
 * terms, tax codes and accounts are sent as codes only; never the revision or the company's name.
 */
export type TradeConfigContext = {
  readonly scope: "tradeConfig";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly code: string;
  readonly name: string;
  readonly active: boolean;
  readonly from: string;
  readonly to: string;
} & (
  | ({ readonly configKind: "tradeParty" } & Pick<
      Party,
      "role" | "apProfile" | "arProfile" | "terms"
    > &
      ListedCodes)
  | ({
      readonly configKind: "tradeProduct";
      readonly type: Product["type"];
      readonly expenseAccount: string | null;
      readonly revenueAccount: string | null;
      readonly inventoryAccount: string | null;
      readonly cogsAccount: string | null;
      readonly shrinkageAccount: string | null;
      readonly overageAccount: string | null;
    } & ListedCodes)
  | ({ readonly configKind: "tradeProfile" } & Omit<Profile, "name" | "from" | "to">)
  | ({ readonly configKind: "tradeTerms" } & Omit<Terms, "name" | "from" | "to">)
  | ({ readonly configKind: "taxCode" } & Pick<
      Tax,
      "mode" | "deductiblePercent" | "inputAccount" | "outputAccount"
    > & {
        /** The first 20 by start date; `omittedRates` counts the rest. */
        readonly rates: readonly Omit<TradeTaxRate, "id">[];
        readonly omittedRates: number;
      })
);
export interface TradeConfigScope {
  readonly kind: "tradeConfig";
  readonly configKind: TradeKind;
  readonly code: string;
  readonly revision: number;
}

/** The service's own guard; the route's contract also holds `code` to the company code rule. */
export function acceptsTradeConfig({ scope }: AiInterpretRequest): boolean {
  return (
    scope.kind === "tradeConfig" &&
    tradeKinds.includes(scope.configKind) &&
    typeof scope.code === "string" &&
    scope.code.length > 0 &&
    scope.code.length <= 60 &&
    Number.isSafeInteger(scope.revision) &&
    scope.revision >= 1
  );
}

function listedCodes(data: Party | Product): ListedCodes {
  const taxCodes = data.allowedTaxCodes.slice(0, TRADE_CONFIG_MAX_LISTED);
  const keys = Object.keys(data.defaultDimensions).sort();
  const shownKeys = keys.slice(0, TRADE_CONFIG_MAX_LISTED);
  return {
    allowedTaxCodes: taxCodes,
    omittedTaxCodes: data.allowedTaxCodes.length - taxCodes.length,
    defaultDimensions: Object.fromEntries(
      shownKeys.map((key) => [key, data.defaultDimensions[key]]),
    ),
    omittedDimensions: keys.length - shownKeys.length,
  };
}

function productAccounts(data: Product) {
  return {
    expenseAccount: data.expenseAccount,
    revenueAccount: data.revenueAccount,
    inventoryAccount: data.inventoryAccount ?? null,
    cogsAccount: data.cogsAccount ?? null,
    shrinkageAccount: data.shrinkageAccount ?? null,
    overageAccount: data.overageAccount ?? null,
  };
}

function taxRates(data: Tax) {
  const byStart = [...data.rates].sort((a, b) => a.from.localeCompare(b.from));
  const shown = byStart.slice(0, TRADE_CONFIG_MAX_LISTED);
  return {
    rates: shown.map(({ from, to, ratePercent }) => ({ from, to, ratePercent })),
    omittedRates: byStart.length - shown.length,
  };
}

/** The row's kind-specific keys (§3), all from the row itself. */
function ruleOf(row: TradeConfig) {
  switch (row.kind) {
    case "tradeParty": {
      const { role, apProfile, arProfile, terms } = row.data;
      return { configKind: row.kind, role, apProfile, arProfile, terms, ...listedCodes(row.data) };
    }
    case "tradeProduct": {
      const { type } = row.data;
      return { configKind: row.kind, type, ...productAccounts(row.data), ...listedCodes(row.data) };
    }
    case "tradeProfile": {
      const { side, controlAccount, advanceAccount, cashAccount, discountAccount } = row.data;
      return {
        configKind: row.kind,
        side,
        controlAccount,
        advanceAccount,
        cashAccount,
        discountAccount,
      };
    }
    case "tradeTerms": {
      const { dueDays, discountDays, discountPercent, allowPartialDiscount } = row.data;
      return { configKind: row.kind, dueDays, discountDays, discountPercent, allowPartialDiscount };
    }
    case "taxCode": {
      const { mode, deductiblePercent, inputAccount, outputAccount } = row.data;
      const rates = taxRates(row.data);
      return {
        configKind: row.kind,
        mode,
        deductiblePercent,
        inputAccount,
        outputAccount,
        ...rates,
      };
    }
  }
}

/**
 * One trade master-data row on the interpretation's single read (D1167 ①): the company, then the
 * row — 2 primary-key reads; referenced objects are never read. An unknown company or row is 404
 * and another revision 409. Read only; no new query.
 */
export async function readTradeConfigContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<TradeConfigContext> {
  if (input.scope.kind !== "tradeConfig") throw new TypeError("tradeConfig scope expected");
  const { company, teaching, language, scope } = input;
  required(await repo.company(company));
  const row = required(await repo.tradeConfig(company, scope.configKind, scope.code));
  if (row.revision !== scope.revision) throw new DomainError("CONFLICT");
  const { name, from, to } = row.data;
  const shared = { scope: "tradeConfig", teaching, language, code: row.code, name } as const;
  return { ...shared, active: row.active, from, to, ...ruleOf(row) } as TradeConfigContext;
}

/** AI-31 (D1167): the registry entry; the listed tax codes, dimensions and rates count as rows. */
export const tradeConfigScope = {
  accepts: acceptsTradeConfig,
  read: readTradeConfigContext,
  rows: (context: { readonly scope: string }) => {
    if (context.scope !== "tradeConfig") return 0;
    const config = context as TradeConfigContext;
    if (config.configKind === "taxCode") return config.rates.length;
    if (config.configKind === "tradeParty" || config.configKind === "tradeProduct")
      return config.allowedTaxCodes.length + Object.keys(config.defaultDimensions).length;
    return 0;
  },
  maxRows: 2 * TRADE_CONFIG_MAX_LISTED,
  claims: (context: AiInterpretContext) =>
    context.scope === "tradeConfig" ? tradeConfigClaimsInstruction(tradeConfigClaims(context)) : "",
};
