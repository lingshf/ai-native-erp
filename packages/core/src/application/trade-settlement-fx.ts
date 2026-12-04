// FX-06 (fx design §6.2, §6.3, D770, D771, D776): the foreign side of a trade settlement — the
// settlement-date rate, each item's H and U shares from FX-01, the realized and U lines, and the
// side-table rows. Accounting-currency settlements never reach this module except the cash rule.
import {
  convertToAccounting,
  settlementShares,
  tradeDocumentError,
  type Company,
  type JournalPlan,
  type TradeFxSettlementItem,
  type TradeSettlementCommand,
} from "@erp/core/domain";
import { FxError } from "./fx-errors.ts";
import { assertNotRevalued } from "./fx-revaluation-guard.ts";
import { readEffectiveFxSettings, type FxSettings } from "./fx-settings.ts";
import type { MasterDataRepository } from "./master-data.ts";
import type { FxSnapshot } from "./trade-fx-amounts.ts";
import {
  bucketLines,
  controlAmounts,
  currencyLineRows,
  fxOpenItem,
  fxValue,
  realizedLine,
  releasedRows,
  type FxExtraLine,
} from "./trade-fx-lines.ts";
import type { FxSettlementRows, FxUnrealizedRow } from "./trade-fx-settlement-repository.ts";
import {
  documentCurrency,
  invoiceRate,
  tradeFxRate,
  type DocumentCurrency,
  type ExpectedRate,
} from "./trade-invoice-fx.ts";
import type { SettlementSelections } from "./trade-settlement-allocation.ts";

/** Accounting amounts of a foreign settlement's journal lines, in the order they are written. */
export interface SettlementLineAmounts {
  /** Per item, per allocated control segment: its share of H + U. */
  readonly controls: readonly (readonly number[])[];
  readonly cash: number;
  readonly discount: number;
  /** The cash account is registered in the settlement currency, so its line keeps the original. */
  readonly cashTxn: boolean;
  readonly extra: readonly FxExtraLine[];
}
export interface SettlementFx {
  readonly snapshot: FxSnapshot;
  readonly settings: FxSettings;
  readonly items: readonly TradeFxSettlementItem[];
  readonly unrealized: readonly FxUnrealizedRow[];
  readonly lines: SettlementLineAmounts;
}
/**
 * A settlement's currency: an unregistered one keeps its pre-FX-06 `currency` error (FX-06 adds
 * no new settlement rejection for it); the accounting one and registered ones resolve as on invoices.
 */
export async function settlementCurrency(
  repo: Pick<MasterDataRepository, "currency">,
  company: Company,
  currency: string,
): Promise<DocumentCurrency> {
  if (currency !== company.currency && !(await repo.currency(company.code, currency))?.active)
    tradeDocumentError("currency", "currency");
  return documentCurrency(repo, company, currency);
}

/**
 * §6.3: true when the cash line keeps the original amount. A cash account registered in another
 * currency is refused; an accounting-currency command may use no registered account at all.
 */
export async function cashAccountTxn(
  repo: Pick<MasterDataRepository, "accountCurrency">,
  company: string,
  account: string,
  currency: string,
): Promise<boolean> {
  const registered = await repo.accountCurrency(company, account);
  if (!registered) return false;
  if (registered.currency !== currency)
    throw new FxError("FX_CASH_CURRENCY", { currency: registered.currency });
  return true;
}

/** Rate, settings, item sources, then each item's shares in selection order. */
export async function settlementFx(
  repo: MasterDataRepository,
  command: TradeSettlementCommand,
  currency: DocumentCurrency,
  { allocations, controls }: SettlementSelections,
  cashTxn: boolean,
  rate: ExpectedRate | undefined,
): Promise<SettlementFx> {
  const { company, accountingDate: day } = command;
  const snapshot = await invoiceRate(repo, company, command.currency, day, rate);
  const settings = await readEffectiveFxSettings(repo, company, day);
  await repo.assertFxItemSources(
    company,
    day,
    controls.map((item) => item.itemId),
  );
  const conversion = {
    rateE8: BigInt(snapshot.rateE8),
    factor: BigInt(snapshot.factor),
    transactionScale: currency.scale,
    accountingScale: currency.company.scale,
  };
  const convert = (minor: number) =>
    fxValue(convertToAccounting(BigInt(minor), conversion)).amountMinor;
  const items: TradeFxSettlementItem[] = [];
  const unrealized: FxUnrealizedRow[] = [];
  const amounts = { controls: [] as number[][], cash: 0, discount: 0, extra: [] as FxExtraLine[] };
  for (const [index, allocation] of allocations.entries()) {
    const { open: item } = await fxOpenItem(repo, company, controls[index], day);
    const cash = convert(allocation.cash);
    const discount = convert(allocation.discount);
    const shares = fxValue(
      settlementShares({
        item,
        appliedMinor: BigInt(allocation.gross),
        paidAccountingMinor: cash + discount,
      }),
    );
    const { historicalShareMinor: hist, unrealizedShareMinor: unreal } = shares;
    amounts.controls.push(controlAmounts(hist + unreal, allocation.segments));
    amounts.cash += Number(cash);
    amounts.discount += Number(discount);
    amounts.extra.push(...bucketLines(item.side, shares.bucketShares));
    if (shares.realizedEffect !== "none")
      amounts.extra.push(realizedLine(settings, shares.realizedMinor, shares.realizedEffect));
    items.push({
      itemId: allocation.itemId,
      histAccMinor: Number(hist),
      unrealizedAccMinor: Number(unreal),
      paidAccMinor: Number(cash + discount),
      discountAccMinor: Number(discount),
      realizedAccMinor: Number(shares.realizedMinor),
      realizedEffect: shares.realizedEffect,
    });
    unrealized.push(...releasedRows(allocation.itemId, shares.bucketShares));
  }
  return { snapshot, settings, items, unrealized, lines: { ...amounts, cashTxn } };
}

/**
 * The cash rule for every settlement, then the foreign side when the command is foreign.
 * `confirming` is null for a preview; a confirmation names the previewed rate (§4.3).
 */
export async function settlementPosting(
  repo: MasterDataRepository,
  command: TradeSettlementCommand,
  currency: DocumentCurrency,
  selections: SettlementSelections,
  { cash, cashAccount }: { readonly cash: number; readonly cashAccount: string },
  confirming: { readonly rate?: ExpectedRate } | null,
): Promise<SettlementFx | null> {
  if (confirming && currency.foreign !== (confirming.rate !== undefined))
    tradeDocumentError("rate", "shape");
  const cashTxn =
    cash > 0 && (await cashAccountTxn(repo, command.company, cashAccount, command.currency));
  if (!currency.foreign) return null;
  const itemIds = selections.controls.map((control) => control.itemId);
  const accounts = cashTxn ? [cashAccount] : [];
  await assertNotRevalued(repo, command.company, command.accountingDate, itemIds, accounts);
  return settlementFx(repo, command, currency, selections, cashTxn, confirming?.rate);
}

/** A foreign settlement's `fx` block; item values equal its fx_settlement_amounts rows. */
export const settlementFxView = (fx: SettlementFx) => ({
  rate: tradeFxRate(fx.snapshot),
  settingsRevision: fx.settings.revision,
  items: fx.items,
});

/** What a posted foreign settlement writes besides its journal, open items and receipt. */
export function settlementFxRows(
  fx: SettlementFx,
  command: TradeSettlementCommand,
  entryId: string,
  plan: JournalPlan,
): FxSettlementRows {
  return {
    settlementId: command.paymentId,
    effectiveDate: command.accountingDate,
    snapshot: fx.snapshot,
    items: fx.items,
    unrealized: fx.unrealized,
    journalLines: currencyLineRows(entryId, plan, () => fx.snapshot),
  };
}
