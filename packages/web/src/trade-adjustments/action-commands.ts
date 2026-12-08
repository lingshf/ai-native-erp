import type { CompanyDto } from "@erp/core/contracts/master-data";
import {
  tradeActionCommandSchema,
  tradeActionConfirmSchema,
  tradeActionPreviewSchema,
  tradeActionReceiptSchema,
  type TradeActionCommandDto,
} from "@erp/core/contracts/trade-documents";
import { masterRequest, MasterDataFailure } from "../master-data-client.ts";
import { fxProblem, type FxProblem } from "../trade-fx/fx-lazy.tsx";
import {
  advanceFx,
  empty,
  key,
  partyCode,
  returnsGoods,
  type Draft,
  type Pending,
  type Saved,
  type T,
} from "./action-draft.ts";
import type { ActionDraftState, ActionItemsState } from "./use-action-entry.ts";
import { inventoryRejection } from "../trade-invoices/inventory-rejection.ts";
import { adjustmentRejection } from "../trade-invoices/inventory-rejection-view.tsx";
import type { ReturnText } from "../ui/inventory-return-labels.ts";

// Everything one render of ActionEntry knows; commands read these render-time values.
export type ActionEntryContext = ActionDraftState &
  ActionItemsState & { company: CompanyDto; t: T; r: ReturnText };

export function changeDraft(entry: ActionEntryContext, patch: Partial<Draft>) {
  entry.sequence.current++;
  entry.setSaved({ draft: { ...entry.draft, ...patch }, pending: null });
  entry.clearPreview();
  entry.setReceipt(null);
  entry.setError(null);
}

export function applyPartyFilter(entry: ActionEntryContext) {
  const value = entry.partyInput.trim();
  if (value !== "" && !partyCode.test(value)) return;
  entry.setPartyInput(value);
  if (value === entry.partyFilter) return;
  entry.client.removeQueries({
    queryKey: ["tradeActionItems", entry.company.code],
  });
  entry.setPartyFilter(value);
  changeDraft(entry, { sourceId: "", targetId: "", items: [] });
}

export function clearEntry(entry: ActionEntryContext) {
  entry.sequence.current++;
  entry.setSaved({ draft: empty(), pending: null });
  entry.clearPreview();
  entry.setReceipt(null);
  if (entry.partyFilter)
    entry.client.removeQueries({
      queryKey: ["tradeActionItems", entry.company.code],
    });
  entry.setPartyFilter("");
  entry.setPartyInput("");
}

function buildCommand({ company, draft, rows }: ActionEntryContext): TradeActionCommandDto {
  const common = {
    company: company.code,
    actionId: draft.actionId,
    kind: draft.kind,
    accountingDate: draft.accountingDate,
    documentDate: draft.documentDate,
    taxDate: draft.taxDate,
  };
  const source = rows.find((row) => row.itemId === draft.sourceId);
  const target = rows.find((row) => row.itemId === draft.targetId);
  switch (draft.kind) {
    case "advance":
      return tradeActionCommandSchema.parse({
        ...common,
        side: draft.side,
        party: draft.party,
        currency: draft.currency || company.currency,
        gross: Number(draft.gross),
        dimensions: {},
      });
    case "credit":
      return tradeActionCommandSchema.parse({
        ...common,
        invoiceId: draft.sourceId,
        revision: source?.revision,
        lines: draft.lines.map(({ sourceLineId, quantity }) => ({
          sourceLineId,
          quantity,
          ...(returnsGoods(rows, draft.sourceId, sourceLineId) ? { movement: "return" } : {}),
        })),
      });
    case "apply":
      return tradeActionCommandSchema.parse({
        ...common,
        sourceId: draft.sourceId,
        sourceRevision: source?.revision,
        targetId: draft.targetId,
        targetRevision: target?.revision,
        gross: Number(draft.gross),
      });
    case "cancel":
      return tradeActionCommandSchema.parse({
        ...common,
        itemId: draft.sourceId,
        revision: source?.revision,
        relatedRevision: draft.relatedRevision ? Number(draft.relatedRevision) : null,
        reason: draft.reason,
      });
    case "reverse":
      return tradeActionCommandSchema.parse({
        ...common,
        settlementId: draft.settlementId,
        items: draft.items.map((itemId) => ({
          itemId,
          revision: rows.find((row) => row.itemId === itemId)?.revision,
        })),
        reason: draft.reason,
      });
  }
}

function report({ t, r, company, setError }: ActionEntryContext, error: unknown) {
  const fx = fxProblem(error);
  if (fx) return setError({ fx });
  // INV-07 (D663): inventory rejections of a cancel or credit name the later invoices to link.
  const rejection = inventoryRejection(error);
  if (rejection) {
    setError(adjustmentRejection(t, r, company.code, rejection));
    return;
  }
  const detail = error instanceof MasterDataFailure ? error.detail?.fieldErrors[0] : null;
  setError(
    detail ? `${t("master.error")} ${detail.path}: ${detail.messageKey}` : t("master.error"),
  );
}

// Writes the envelope and reads it back before sending; false means storage cannot be trusted.
function persistPending({ company, setStorageFailed }: ActionEntryContext, next: Saved) {
  try {
    const value = JSON.stringify(next);
    sessionStorage.setItem(key(company.code), value);
    if (sessionStorage.getItem(key(company.code)) !== value) {
      setStorageFailed(true);
      return false;
    }
  } catch {
    setStorageFailed(true);
    return false;
  }
  return true;
}

// Sync on purpose: every early return and parse error must settle in the same tick as the click,
// exactly like the inline code it replaces, so React batches busy on and off together.
function stagePending(entry: ActionEntryContext): Pending | null {
  const { saved, preview } = entry;
  if (!preview && !saved.pending) return null;
  if (!saved.pending) entry.setUncertain(false);
  const rate = advanceFx(preview)?.rate;
  const pending =
    saved.pending ??
    tradeActionConfirmSchema.parse({
      command: buildCommand(entry),
      fingerprint: preview?.fingerprint,
      idempotencyKey: crypto.randomUUID(),
      confirmation: "POST",
      ...(rate && { rate: { validFrom: rate.validFrom, version: rate.version } }),
    });
  const next = { ...saved, pending };
  if (!persistPending(entry, next)) return null;
  entry.setSaved(next);
  return pending;
}

function failAction(entry: ActionEntryContext, error: unknown, confirm: boolean) {
  // AI-24 (D1079 ⑤): no ✦ after a failed request, even where the old preview stays shown.
  entry.setPreviewTarget(null);
  report(entry, error);
  if (error instanceof MasterDataFailure && error.kind === "http" && (error.status ?? 500) < 500) {
    entry.setSaved((saved) => ({ ...saved, pending: null }));
    entry.clearPreview();
  } else if (confirm) entry.setUncertain(true);
}

export async function runAction(entry: ActionEntryContext, confirm: boolean) {
  if (entry.running.current || entry.storageFailed || (!confirm && entry.locked)) return;
  if (!confirm) return requestPreview(entry, null);
  const stale = await confirmAction(entry);
  // FX-08b design decision 5: a corrected rate is previewed again and confirmed by the user anew.
  if (stale) await requestPreview(entry, { fx: stale });
}

/** Previews the draft; `notice` stays shown above the new preview. */
async function requestPreview(entry: ActionEntryContext, notice: { fx: FxProblem } | null) {
  const { sequence, running } = entry;
  running.current = true;
  entry.setBusy(true);
  entry.setError(notice);
  const version = ++sequence.current;
  try {
    const command = buildCommand(entry);
    const result = await masterRequest("/api/v1/trade/actions/preview", tradeActionPreviewSchema, {
      method: "POST",
      body: command,
    });
    if (sequence.current === version) entry.showPreview(result, command);
  } catch (error) {
    if (sequence.current === version) failAction(entry, error, false);
  } finally {
    running.current = false;
    // `running` allows one request in flight, so busy ends with it even when an edit superseded it.
    entry.setBusy(false);
  }
}

/** Sends the pending envelope; returns the problem when the server corrected the rate. */
async function confirmAction(entry: ActionEntryContext): Promise<FxProblem | null> {
  const { sequence, running } = entry;
  running.current = true;
  entry.setBusy(true);
  entry.setError(null);
  const version = ++sequence.current;
  try {
    const pending = stagePending(entry);
    if (!pending) return null;
    const result = await masterRequest("/api/v1/trade/actions", tradeActionReceiptSchema, {
      method: "POST",
      body: pending,
    });
    if (sequence.current !== version) return null;
    entry.setReceipt(result);
    entry.clearPreview();
    entry.setSaved({ draft: empty(), pending: null });
    await entry.page.refetch();
  } catch (error) {
    if (sequence.current !== version) return null;
    failAction(entry, error, true);
    const problem = fxProblem(error);
    if (problem?.reason === "FX_RATE_STALE") return problem;
  } finally {
    running.current = false;
    entry.setBusy(false);
  }
  return null;
}
