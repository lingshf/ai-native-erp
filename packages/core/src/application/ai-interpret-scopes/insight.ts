import { DomainError } from "@erp/core/domain";
import { insightCategoryOrder, readInsights, type InsightCategory } from "../insights.ts";
import type { MasterDataRepository } from "../master-data.ts";
import type { AiInterpretRequest } from "./index.ts";

/**
 * AI-05 `insight` (AI epic §2.1 insight row, D839): the only keys sent for this scope. One home
 * list item's category and figures for the month; never its document numbers or party names.
 */
export interface InsightContext {
  readonly scope: "insight";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly month: string;
  readonly category: InsightCategory;
  readonly count: number;
  readonly amount?: string;
  readonly currency?: string;
}

/** A known category, and a three-letter currency only where the category is per currency. */
export function acceptsInsight({ scope }: AiInterpretRequest): boolean {
  if (scope.kind !== "insight" || !insightCategoryOrder.includes(scope.category as InsightCategory))
    return false;
  const perCurrency = ["overdueReceivables", "overduePayables", "fxExposure"].includes(
    scope.category,
  );
  return perCurrency ? /^[A-Z]{3}$/.test(scope.currency ?? "") : scope.currency === undefined;
}

/** The month's item of that category (and currency), or NOT_FOUND when the list has none. */
export async function readInsightContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<InsightContext> {
  const { scope } = input;
  if (scope.kind !== "insight") throw new TypeError("insight scope expected");
  const item = (await readInsights(repo, input.company, input.month)).find(
    (entry) => entry.category === scope.category && entry.currency === scope.currency,
  );
  if (!item) throw new DomainError("NOT_FOUND");
  return {
    scope: "insight",
    teaching: input.teaching,
    language: input.language,
    month: input.month,
    category: item.category,
    count: item.count,
    ...(item.amount !== undefined && { amount: item.amount }),
    ...(item.currency !== undefined && { currency: item.currency }),
  };
}
