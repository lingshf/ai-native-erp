import type { TradeConfigContext } from "@erp/core/application";
import {
  type DimensionConfig,
  type DimensionMap,
  type TradeConfig,
  checkTradeDefaultDimensions,
  validateTradeConfig,
} from "@erp/core/domain";

// AI-31 (D990) AC5: a widest sample only counts if the domain could save the row it stands for.
// This rebuilds that row — the listed items plus as many more as the context says were omitted,
// each sorting after the listed ones — and runs the domain's own checks on it.

const more = <T>(count: number, item: (index: number) => T) =>
  Array.from({ length: count }, (_, index) => item(index));

function savedTaxCodes(listed: readonly string[], omitted: number) {
  return [...listed, ...more(omitted, (i) => `ZT${i}`)];
}

function savedDimensions(listed: DimensionMap, omitted: number): DimensionMap {
  return { ...listed, ...Object.fromEntries(more(omitted, (i) => [`ZD${i}`, null])) };
}

/** Listed rates keep their dates; the omitted ones come one a year after the last listed. */
function savedRates(context: Extract<TradeConfigContext, { configKind: "taxCode" }>) {
  const lastYear = Number(context.rates.at(-1)?.to.slice(0, 4) ?? context.from.slice(0, 4));
  const later = more(context.omittedRates, (i) => ({
    from: `${lastYear + 1 + i}-02-01`,
    to: `${lastYear + 1 + i}-02-02`,
    ratePercent: "0",
  }));
  return [...context.rates, ...later].map((rate, i) => ({ id: `R${i}`, ...rate }));
}

export function savedRowOf(context: TradeConfigContext): TradeConfig {
  const { code, active, name, from, to } = context;
  const row = { code, active, revision: 1 };
  switch (context.configKind) {
    case "tradeParty": {
      const { role, apProfile, arProfile, terms } = context;
      const allowedTaxCodes = savedTaxCodes(context.allowedTaxCodes, context.omittedTaxCodes);
      const defaultDimensions = savedDimensions(
        context.defaultDimensions,
        context.omittedDimensions,
      );
      return {
        ...row,
        kind: "tradeParty",
        data: {
          name,
          from,
          to,
          role,
          apProfile,
          arProfile,
          terms,
          allowedTaxCodes,
          defaultDimensions,
        },
      };
    }
    case "tradeProduct": {
      const { type, expenseAccount, revenueAccount, inventoryAccount, cogsAccount } = context;
      const { shrinkageAccount, overageAccount } = context;
      const accounts = {
        expenseAccount,
        revenueAccount,
        inventoryAccount,
        cogsAccount,
        shrinkageAccount,
        overageAccount,
      };
      const allowedTaxCodes = savedTaxCodes(context.allowedTaxCodes, context.omittedTaxCodes);
      const defaultDimensions = savedDimensions(
        context.defaultDimensions,
        context.omittedDimensions,
      );
      return {
        ...row,
        kind: "tradeProduct",
        data: { name, from, to, type, ...accounts, allowedTaxCodes, defaultDimensions },
      };
    }
    case "tradeProfile": {
      const { side, controlAccount, advanceAccount, cashAccount, discountAccount } = context;
      const accounts = { controlAccount, advanceAccount, cashAccount, discountAccount };
      return { ...row, kind: "tradeProfile", data: { name, from, to, side, ...accounts } };
    }
    case "tradeTerms": {
      const { dueDays, discountDays, discountPercent, allowPartialDiscount } = context;
      const terms = { dueDays, discountDays, discountPercent, allowPartialDiscount };
      return { ...row, kind: "tradeTerms", data: { name, from, to, ...terms } };
    }
    case "taxCode": {
      const { mode, deductiblePercent, inputAccount, outputAccount } = context;
      const rates = savedRates(context);
      return {
        ...row,
        kind: "taxCode",
        data: { name, from, to, mode, deductiblePercent, inputAccount, outputAccount, rates },
      };
    }
  }
}

/** Every dimension and value the row names, active over its whole date range. */
function catalogFor(range: { from: string; to: string }, map: DimensionMap): DimensionConfig[] {
  const base = { revision: 1, active: true, from: range.from, to: range.to };
  return Object.entries(map).flatMap(([key, value]) => [
    { ...base, kind: "dimension" as const, code: key, name: key },
    ...(value === null
      ? []
      : [{ ...base, kind: "value" as const, dimension: key, code: value, name: value }]),
  ]);
}

/** Throws the domain's INVALID_INPUT when no saved row could produce this context. */
export function checkSavable(context: TradeConfigContext): void {
  const row = savedRowOf(context);
  validateTradeConfig(row);
  if (row.kind === "tradeParty" || row.kind === "tradeProduct") {
    const { defaultDimensions } = row.data;
    checkTradeDefaultDimensions(
      row.data,
      defaultDimensions,
      catalogFor(row.data, defaultDimensions),
    );
  }
}
