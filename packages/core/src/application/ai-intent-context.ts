import {
  DomainError,
  intentDate,
  intentDefaultTaxCode,
  intentDimensionValues,
  intentPartySides,
  intentPrefilter,
  intentProductSides,
  intentTaxRate,
  aiIntentLimits,
  journalError,
  type AiIntentContext,
  type IntentProductTaxCodes,
  type Page,
  type TradeConfig,
  type TradeKind,
} from "@erp/core/domain";
import type { MasterDataRepository } from "./master-data.ts";
import type { AiRequest } from "./ai-assistant.ts";

async function everything<T>(page: (cursor?: string) => Promise<Page<T>>): Promise<T[]> {
  const items: T[] = [];
  let cursor: string | undefined;
  do {
    const next = await page(cursor);
    items.push(...next.items);
    cursor = next.nextCursor ?? undefined;
  } while (cursor !== undefined);
  return items;
}
const query = (cursor?: string) => ({ limit: 500, ...(cursor !== undefined ? { cursor } : {}) });
function trade<K extends TradeKind>(repo: MasterDataRepository, company: string, kind: K) {
  return everything((cursor) => repo.tradePage(company, kind, query(cursor))) as Promise<
    TradeConfig<K>[]
  >;
}

/**
 * D832 §2.1 AI-02 row, exactly: one company, its open month, eligible parties and products (with
 * `sides`), tax codes in force, currencies, manual accounts and dimension values. No balances,
 * open items or documents. Accounts and dimension values are returned uncapped so the service can
 * refuse an oversized scope (`scope_too_large`) instead of silently truncating it.
 */
export async function readIntentContext(
  repo: MasterDataRepository,
  input: AiRequest,
): Promise<AiIntentContext> {
  const owner = await repo.company(input.company),
    period = await repo.period(input.company, input.month);
  if (!owner || !period) throw new DomainError("NOT_FOUND");
  if (period.status !== "open") journalError("date", "period");
  const date = intentDate(input.month);
  const taxes = await trade(repo, input.company, "taxCode");
  const taxCodes = new Map(taxes.map((tax) => [tax.code, tax]));
  const parties = (await trade(repo, input.company, "tradeParty")).flatMap((party) => {
    const sides = intentPartySides(party, date);
    return sides.length ? [{ code: party.code, name: party.data.name, sides }] : [];
  });
  const products = (await trade(repo, input.company, "tradeProduct")).flatMap((product) => {
    const sides = intentProductSides(product, date);
    if (!sides.length) return [];
    const { name, type, allowedTaxCodes } = product.data;
    const taxCode = intentDefaultTaxCode(allowedTaxCodes, taxCodes, date);
    return [{ code: product.code, name, type, sides, taxCode }];
  });
  const accounts = await everything((cursor) => repo.accounts(input.company, query(cursor)));
  const currencies = await everything((cursor) => repo.currencies(input.company, query(cursor)));
  return {
    company: {
      code: owner.code,
      name: owner.name,
      currency: owner.currency,
      scale: owner.scale,
    },
    period: { month: input.month, date },
    parties: intentPrefilter(parties, input.prompt, aiIntentLimits.parties),
    products: intentPrefilter(products, input.prompt, aiIntentLimits.products),
    taxCodes: taxes.flatMap((tax) => {
      const ratePercent = intentTaxRate(tax, date);
      return ratePercent === null ? [] : [{ code: tax.code, ratePercent }];
    }),
    currencies: currencies.filter((item) => item.active).map((item) => item.code),
    accounts: accounts
      .filter((row) => row.active && row.manualAllowed)
      .map(({ code, name, reportGroup, normalSide }) => ({ code, name, reportGroup, normalSide })),
    dimensions: intentDimensionValues(await repo.dimensionCatalog(input.company), date),
  };
}

/**
 * D865 AC3: the default tax codes of products outside the context, read by code with the same rule
 * as the context's `taxCode`. An inactive product keeps its default so the preview reports it.
 */
export async function readIntentProductTaxCodes(
  repo: MasterDataRepository,
  company: string,
  month: string,
  codes: readonly string[],
): Promise<IntentProductTaxCodes> {
  const date = intentDate(month);
  const products = await repo.tradeConfigsByCodes(company, "tradeProduct", [...new Set(codes)]);
  const allowed = [...new Set(products.flatMap((product) => product.data.allowedTaxCodes))].sort();
  const taxes = await repo.tradeConfigsByCodes(company, "taxCode", allowed);
  const taxCodes = new Map(taxes.map((tax) => [tax.code, tax]));
  return Object.fromEntries(
    products.map((product) => [
      product.code,
      intentDefaultTaxCode(product.data.allowedTaxCodes, taxCodes, date),
    ]),
  );
}
