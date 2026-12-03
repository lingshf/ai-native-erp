import type { MasterDataRepository } from "../master-data.ts";
import { required } from "../trade-item-detail.ts";
import type { AiInterpretRequest } from "./index.ts";
import { decimalAmounts, monthReportDates } from "./trade-amounts.ts";

const amountNames = {
  subledger: "subledgerMinor",
  tradeGl: "tradeGlMinor",
  openingGl: "openingGlMinor",
  otherSource: "otherSourceMinor",
  gl: "glMinor",
  tradeDifference: "tradeDifferenceMinor",
  difference: "differenceMinor",
} as const;

/**
 * AI-06 `reconciliation` (AI epic §2.1, D864): the only keys sent for this scope. One row per
 * control account of `GET /api/v1/trade/reports/reconciliation`, its seven amounts as signed
 * decimal strings at the accounting currency's scale. No journal or party.
 */
export interface ReconciliationContext {
  readonly scope: "reconciliation";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly month: string;
  readonly cutoff: string;
  readonly accounts: readonly ({
    readonly code: string;
    readonly name: string;
    readonly currency: string;
  } & Record<keyof typeof amountNames, string>)[];
}

/** Reads every account; the registry's row limit turns more than 50 into `invalid`. */
export async function readReconciliationContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<ReconciliationContext> {
  const owner = required(await repo.company(input.company));
  const { cutoff } = monthReportDates(input.month);
  const rows = await repo.tradeReconciliation(owner.code, cutoff);
  return {
    scope: "reconciliation",
    teaching: input.teaching,
    language: input.language,
    month: input.month,
    cutoff,
    accounts: await Promise.all(
      rows.map(async (row) => ({
        code: row.account,
        name: required(await repo.account(owner.code, row.account)).name,
        currency: owner.currency,
        ...decimalAmounts(row, amountNames, owner.scale),
      })),
    ),
  };
}
