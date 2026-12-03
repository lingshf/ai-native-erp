import { formatMinor, type TradeSide } from "@erp/core/domain";
import type { MasterDataRepository } from "../master-data.ts";
import { required } from "../trade-item-detail.ts";
import { ageingTotals, type TradeOverdueItem } from "../trade-reporting.ts";
import type { AiInterpretRequest } from "./index.ts";
import { currencyScale, decimalAmounts, monthReportDates } from "./trade-amounts.ts";

/** §2.1 AI-06 `ageing`: at most this many overdue items are sent. */
export const AGEING_OVERDUE_LIMIT = 10;
const totalNames = {
  invoiceGross: "invoiceGrossMinor",
  notDue: "notDue",
  overdue1_30: "overdue1_30",
  overdue31_60: "overdue31_60",
  overdue61_90: "overdue61_90",
  overdue91Plus: "overdue91Plus",
  creditGross: "creditGrossMinor",
  advanceGross: "advanceGrossMinor",
} as const;
type AgeingAmount = keyof typeof totalNames | "accGross";

/**
 * AI-06 `ageing` (AI epic §2.1, D864): the only keys sent for this scope. The open-items report's
 * per-currency totals (accounting currency first, `accGross` in it; never added across currencies)
 * and the most overdue invoices. No party, document number or itemId. Amounts are decimal strings.
 */
export interface AgeingContext {
  readonly scope: "ageing";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly month: string;
  readonly ageingDate: string;
  /** Null means both sides. */
  readonly side: TradeSide | null;
  readonly currencies: readonly ({ readonly currency: string } & Record<AgeingAmount, string>)[];
  readonly overdue: readonly {
    readonly currency: string;
    readonly remaining: string;
    readonly dueDate: string;
    readonly overdueDays: number;
    readonly bucket: TradeOverdueItem["ageingBucket"];
  }[];
}

export function acceptsAgeing({ scope }: AiInterpretRequest): boolean {
  return scope.kind === "ageing" && (scope.side === undefined || ["AP", "AR"].includes(scope.side));
}

/** Reads every currency; the registry's row limit turns more than 10 into `invalid`. */
export async function readAgeingContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<AgeingContext> {
  if (input.scope.kind !== "ageing") throw new TypeError("ageing scope expected");
  const { side } = input.scope;
  const owner = required(await repo.company(input.company));
  const dates = monthReportDates(input.month);
  const found = await repo.tradeAgeing(
    owner.code,
    side === undefined ? {} : { side },
    dates.cutoff,
    dates.ageingDate,
    AGEING_OVERDUE_LIMIT,
  );
  const codes = new Set([...found.totals, ...found.overdue].map((row) => row.currency));
  const scales = new Map(
    await Promise.all(
      [...codes].map(async (code) => [code, await currencyScale(repo, owner, code)] as const),
    ),
  );
  // Every currency read above is in the map; the accounting one may only appear via ageingTotals.
  const scaleOf = (currency: string) => scales.get(currency) ?? owner.scale;
  return {
    scope: "ageing",
    teaching: input.teaching,
    language: input.language,
    month: input.month,
    ageingDate: dates.ageingDate,
    side: side ?? null,
    currencies: ageingTotals(owner.currency, found.totals).map((group) => ({
      currency: group.currency,
      ...decimalAmounts(group, totalNames, scaleOf(group.currency)),
      accGross: formatMinor(group.accGrossMinor, owner.scale),
    })),
    overdue: found.overdue.map((item) => ({
      currency: item.currency,
      remaining: formatMinor(item.remainingGrossMinor, scaleOf(item.currency)),
      dueDate: item.dueDate,
      overdueDays: item.overdueDays,
      bucket: item.ageingBucket,
    })),
  };
}
