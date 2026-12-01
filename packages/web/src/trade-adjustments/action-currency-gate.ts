import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { TradeActionCommandDto } from "@erp/core/contracts/trade-documents";
import { tradeItemDetailSchema } from "@erp/core/contracts/trade-reporting";
import { masterRequest, MasterDataFailure } from "../master-data-client.ts";
import { isForeign } from "../trade-money.ts";
import { fxInterimLabels } from "../ui/fx-interim-labels.ts";
import type { Language } from "../ui/index.ts";
import type { Draft, Saved } from "./action-draft.ts";
import type { ActionEntryContext } from "./action-commands.ts";
import type { OpenItem } from "./use-action-entry.ts";

// FX-05 send gate until FX-08 (the server accepts foreign actions since FX-06): an adjustment may
// only reference items known to be in the accounting currency. A known currency is one from the
// loaded rows or from a single-item read; null records an item the read did not find. Unknown is
// never eligible.
type CurrencyContext = {
  company: Pick<CompanyDto, "code" | "currency">;
  rows: readonly OpenItem[];
  currencies: ReadonlyMap<string, string | null>;
};

function commandIds(command: TradeActionCommandDto): string[] {
  switch (command.kind) {
    case "advance":
      return [];
    case "credit":
      return [command.invoiceId];
    case "apply":
      return [command.sourceId, command.targetId];
    case "cancel":
      return [command.itemId];
    case "reverse":
      return command.items.map((item) => item.itemId);
  }
}

function draftIds(draft: Draft): string[] {
  switch (draft.kind) {
    case "advance":
      return [];
    case "apply":
      return [draft.sourceId, draft.targetId];
    case "reverse":
      return draft.items;
    default:
      return [draft.sourceId];
  }
}

/** Open items the next request would reference: the saved confirmation's, else the draft's. */
export function referencedIds({ draft, pending }: Saved): string[] {
  const ids = pending ? commandIds(pending.command) : draftIds(draft);
  return [...new Set(ids.filter((id) => id !== ""))];
}

function knownCurrency(context: CurrencyContext, id: string): string | null | undefined {
  const row = context.rows.find((item) => item.itemId === id);
  return row ? row.currency : context.currencies.get(id);
}

/** True when the draft or saved confirmation references an item known not to be eligible. */
export function referencesForeign(context: CurrencyContext & { saved: Saved }): boolean {
  return referencedIds(context.saved).some((id) => {
    const currency = knownCurrency(context, id);
    return currency !== undefined && currency !== context.company.currency;
  });
}

/** The two-sentence hint below the item selects, while any listed or referenced item is foreign. */
function foreignActionHint(
  context: CurrencyContext & { saved: Saved },
  language: Language,
): string | null {
  if (context.saved.draft.kind === "advance") return null;
  const listed = context.rows.some((row) => isForeign(context.company, row));
  return listed || referencesForeign(context) ? fxInterimLabels[language].actionsUnavailable : null;
}

/** What the entry shows while foreign items are listed or referenced. */
export function foreignActionState(
  context: CurrencyContext & { saved: Saved },
  language: Language,
) {
  return {
    blocked: referencesForeign(context),
    hint: foreignActionHint(context, language),
    foreign: (row: OpenItem) => isForeign(context.company, row),
  };
}

async function readCurrency(company: string, id: string): Promise<string | null> {
  try {
    const detail = await masterRequest(
      `/api/v1/trade/reports/open-items/${encodeURIComponent(id)}?company=${encodeURIComponent(company)}`,
      tradeItemDetailSchema,
    );
    return detail.selected.currency;
  } catch (error) {
    if (error instanceof MasterDataFailure && error.status === 404) return null;
    throw error;
  }
}

function settle(
  entry: ActionEntryContext,
  ids: string[],
  currencies: CurrencyContext["currencies"],
) {
  const eligible = ids.every(
    (id) => knownCurrency({ ...entry, currencies }, id) === entry.company.currency,
  );
  entry.setGateRejected(!eligible);
  return eligible;
}

async function readAndSettle(entry: ActionEntryContext, ids: string[], unknown: string[]) {
  let read: (string | null)[];
  try {
    read = await Promise.all(unknown.map((id) => readCurrency(entry.company.code, id)));
  } catch {
    entry.setError(entry.t("master.error"));
    entry.setGateRejected(true);
    return false;
  }
  const currencies = new Map(entry.currencies);
  for (const [index, id] of unknown.entries()) currencies.set(id, read[index] ?? null);
  entry.setCurrencies(currencies);
  return settle(entry, ids, currencies);
}

/**
 * Resolves every referenced item's currency before a preview or confirmation is sent; false means
 * send nothing because an item is foreign, missing or unreadable. The draft and the saved
 * confirmation stay as they are, and a failed read shows the existing network error. Answers in
 * the same tick when every item is already known, so accounting-currency flows keep their timing.
 */
export function passCurrencyGate(entry: ActionEntryContext): boolean | Promise<boolean> {
  const ids = referencedIds(entry.saved);
  const unknown = ids.filter((id) => knownCurrency(entry, id) === undefined);
  return unknown.length === 0
    ? settle(entry, ids, entry.currencies)
    : readAndSettle(entry, ids, unknown);
}
