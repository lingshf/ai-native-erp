// FX-07 (fx design §7.1, §7.2, §7.4): the objects of each scope as of D, their closing rates and
// deltas. Scopes differ only here: which objects are read and which direction their balance has.
import {
  type Company,
  type RevaluationObjectDelta,
  type UnrealizedAccounts,
  revaluationDelta,
  selectRate,
} from "@erp/core/domain";
import { FxError } from "./fx-errors.ts";
import type {
  FxRevaluationAccountRow,
  FxRevaluationItemRow,
  FxRevaluationLineRow,
  FxRevaluationObjectKind,
  FxRevaluationScope,
  FxRevaluationSegment,
} from "./fx-revaluation-repository.ts";
import type { MasterDataRepository } from "./master-data.ts";
import { fxValue, isDebitBalance } from "./trade-fx-lines.ts";
import type { FxUnrealizedRow } from "./trade-fx-settlement-repository.ts";

/** One object to revalue; `debit` is the direction its balance and basis are measured in. */
export interface RevaluationObject {
  readonly kind: FxRevaluationObjectKind;
  readonly id: string;
  readonly currency: string;
  readonly balanceTxnMinor: number;
  readonly beforeAccMinor: number;
  readonly controlAccount: string;
  readonly debit: boolean;
  /** Control segments of an item; empty for an account, which posts on dimension key `{}`. */
  readonly segments: readonly FxRevaluationSegment[];
}

/** The closing rate version a currency is revalued at, with the currency's scale. */
export interface ClosingRate {
  readonly currency: string;
  readonly validFrom: string;
  readonly version: number;
  readonly rateE8: number;
  readonly factor: number;
  readonly scale: number;
}

/** What the objects of one run write: a line each, U entries and control deltas to pack. */
export interface RevaluedObjects {
  readonly lines: readonly FxRevaluationLineRow[];
  readonly unrealized: readonly FxUnrealizedRow[];
  readonly deltas: readonly RevaluationObjectDelta[];
}

const itemObject = (row: FxRevaluationItemRow): RevaluationObject => ({
  kind: "item",
  id: row.itemId,
  currency: row.currency,
  balanceTxnMinor: row.balanceTxnMinor,
  beforeAccMinor: row.balanceAccMinor,
  controlAccount: row.controlAccount,
  debit: isDebitBalance(row),
  segments: row.segments,
});

/** Account balances are debit-positive, so an asset and a liability share one direction. */
const accountObject = (row: FxRevaluationAccountRow): RevaluationObject => ({
  kind: "account",
  id: row.account,
  currency: row.currency,
  balanceTxnMinor: row.balanceTxnMinor,
  beforeAccMinor: row.balanceAccMinor,
  controlAccount: row.account,
  debit: true,
  segments: [],
});

/** §7.1: the scope's objects as of `date`, by object id. */
export async function revaluationObjects(
  repo: MasterDataRepository,
  company: string,
  scope: FxRevaluationScope,
  date: string,
): Promise<RevaluationObject[]> {
  if (scope === "items") return (await repo.fxRevaluationItems(company, date)).map(itemObject);
  // §7.1: nothing posts foreign amounts to gl-scope accounts yet, so gl is always empty.
  if (scope === "gl") return [];
  return (await repo.fxRevaluationAccounts(company, date)).map(accountObject);
}

/** §7.4: `items` objects already settled or acted on after `date`; other scopes have none. */
export const laterObjects = (
  repo: MasterDataRepository,
  company: string,
  scope: FxRevaluationScope,
  date: string,
): Promise<string[]> =>
  scope === "items" ? repo.fxRevaluationLaterItems(company, date) : Promise.resolve([]);

/** The closing rate of each currency on `date`; FX_RATE_MISSING names the first one missing. */
export async function closingRates(
  repo: MasterDataRepository,
  company: string,
  currencies: readonly string[],
  date: string,
): Promise<Map<string, ClosingRate>> {
  const rates = new Map<string, ClosingRate>();
  for (const currency of [...new Set(currencies)].sort()) {
    const found = await repo.effectiveFxRate(company, "closing", currency, date);
    const selected = selectRate(found ? [found] : [], {
      type: "closing",
      currency,
      businessDate: date,
    });
    if (!selected.ok) throw new FxError("FX_RATE_MISSING", { currency, date });
    const registered = await repo.currency(company, currency);
    if (!registered) throw new FxError("FX_CURRENCY_UNKNOWN", { currency });
    const { effectiveDate: validFrom, version, rateE8, factor } = selected.rate;
    const scale = registered.scale;
    rates.set(currency, {
      currency,
      validFrom,
      version,
      rateE8: Number(rateE8),
      factor: Number(factor),
      scale,
    });
  }
  return rates;
}

function objectDelta(object: RevaluationObject, rate: ClosingRate, accountingScale: number) {
  return fxValue(
    revaluationDelta({
      balanceMinor: BigInt(object.balanceTxnMinor),
      conversion: {
        rateE8: BigInt(rate.rateE8),
        factor: BigInt(rate.factor),
        transactionScale: rate.scale,
        accountingScale,
      },
      currentAccountingMinor: BigInt(object.beforeAccMinor),
      segmentsRemainingMinor: object.segments.map((segment) => BigInt(segment.remainingMinor)),
    }),
  );
}

/**
 * §7.2: every object gets a line, zero deltas included (D793); each non-zero segment delta is a
 * control delta (debit-positive) and, for an item, a U entry on the gain or loss bucket.
 */
export function revaluedObjects(
  objects: readonly RevaluationObject[],
  rates: ReadonlyMap<string, ClosingRate>,
  company: Pick<Company, "scale">,
  accounts: UnrealizedAccounts,
): RevaluedObjects {
  const lines: FxRevaluationLineRow[] = [];
  const unrealized: FxUnrealizedRow[] = [];
  const deltas: RevaluationObjectDelta[] = [];
  for (const object of objects) {
    const rate = rates.get(object.currency) as ClosingRate;
    const { targetMinor, deltaMinor, segmentDeltasMinor } = objectDelta(
      object,
      rate,
      company.scale,
    );
    const { validFrom, version, rateE8, factor } = rate;
    lines.push({
      objectKind: object.kind,
      objectId: object.id,
      currency: object.currency,
      balanceTxnMinor: object.balanceTxnMinor,
      ...{ validFrom, version, rateE8, factor },
      targetAccMinor: Number(targetMinor),
      beforeAccMinor: object.beforeAccMinor,
      deltaAccMinor: Number(deltaMinor),
    });
    const parts = object.segments.length
      ? object.segments.map(
          (segment, index) => [segment.dimensionKey, segmentDeltasMinor[index]] as const,
        )
      : ([["{}", deltaMinor]] as const);
    for (const [dimensionKey, partMinor] of parts) {
      if (partMinor === 0n) continue;
      const controlMinor = object.debit ? partMinor : -partMinor;
      deltas.push({
        controlAccount: object.controlAccount,
        dimensionKey,
        deltaMinor: controlMinor,
      });
      if (object.kind !== "item") continue;
      const plAccount = controlMinor > 0n ? accounts.unrealizedGain : accounts.unrealizedLoss;
      unrealized.push({
        itemId: object.id,
        plAccount,
        dimensionKey,
        amountAccMinor: Number(partMinor),
      });
    }
  }
  return { lines, unrealized, deltas };
}
