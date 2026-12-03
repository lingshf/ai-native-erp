import type { FormEvent } from "react";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import { tradeOrderPreviewSchema } from "@erp/core/contracts/trade-documents";
import { tradeQuoteCommandSchema, tradeQuoteSchema } from "@erp/core/contracts/trade-quotes";
import { masterRequest } from "../master-data-client.ts";
import type { LineField } from "../trade-orders/order-entry-fields.tsx";
import {
  withAddedLine,
  withLineValue,
  withoutLine,
  withoutLineIssues,
} from "../trade-orders/order-line-edits.ts";
import { requestFailure, shapeFailure } from "../trade-orders/order-failure.ts";
import { type QuoteDraft, blankQuoteDraft, toQuoteCommand } from "./quote-draft.ts";
import { type QT, type Quote, quoteListKey } from "./quote-model.ts";
import type { QuoteEntryState } from "./use-quote-entry.ts";

// One render's state and props; every command reads this snapshot.
export type QuoteEntryContext = QuoteEntryState & {
  company: CompanyDto;
  t: QT;
  onSaved: (quote: Quote) => void;
};

function edit(entry: QuoteEntryContext, change: Partial<QuoteDraft>) {
  entry.setDraft((current) => ({ ...current, ...change }));
  entry.setDirty(true);
  entry.setSaved(null);
  entry.setPreview(null);
}

function removeLine(entry: QuoteEntryContext, lineId: string) {
  edit(entry, { lines: withoutLine(entry.draft.lines, lineId) });
  entry.setFailure((current) => withoutLineIssues(current, lineId));
}

function discard(entry: QuoteEntryContext) {
  if (entry.busy || !window.confirm(entry.t("tord.discardConfirm"))) return;
  entry.setDraft(blankQuoteDraft(entry.businessDay));
  entry.setDirty(false);
  entry.setAiOrigin(false);
  entry.setFailure(null);
  entry.setPreview(null);
}

/** The draft as a contract-valid command, or null after marking the fields it rejects. */
function checkedCommand(entry: QuoteEntryContext, invalid: "tord.invalid" | "tord.previewInvalid") {
  const command = toQuoteCommand(entry.company, entry.draft);
  const checked = tradeQuoteCommandSchema.safeParse(command);
  if (checked.success) return checked.data;
  entry.setFailure(shapeFailure(entry.t(invalid), checked.error.issues, command.lines));
  return null;
}

async function preview(entry: QuoteEntryContext) {
  if (entry.busy) return;
  const command = checkedCommand(entry, "tord.previewInvalid");
  if (!command) {
    entry.setPreviewFocus({ to: "button" });
    return;
  }
  entry.setWorking("preview");
  entry.setFailure(null);
  entry.setSaved(null);
  try {
    const body = { method: "POST", body: command } as const;
    entry.setPreview(
      await masterRequest("/api/v1/trade/quotes/preview", tradeOrderPreviewSchema, body),
    );
    entry.setPreviewFocus({ to: "result" });
  } catch (error) {
    const messages = {
      invalid: entry.t("tord.previewInvalid"),
      other: entry.t("tord.previewFailed"),
    };
    entry.setPreview(null);
    entry.setFailure(requestFailure(entry.t, error, command.lines, messages));
    entry.setPreviewFocus({ to: "button" });
  } finally {
    entry.setWorking(null);
  }
}

async function save(entry: QuoteEntryContext, event: FormEvent) {
  event.preventDefault();
  if (entry.busy) return;
  const command = checkedCommand(entry, "tord.invalid");
  if (!command) return;
  entry.setWorking("save");
  entry.setFailure(null);
  try {
    const aiFilled = entry.aiOrigin && { aiFilled: true };
    const body = { method: "POST", body: { ...command, ...aiFilled } } as const;
    const quote = await masterRequest("/api/v1/trade/quotes", tradeQuoteSchema, body);
    entry.setSaved(quote);
    entry.setPreview(null);
    entry.setDraft(blankQuoteDraft(entry.businessDay));
    entry.setDirty(false);
    entry.setAiOrigin(false);
    void entry.client.resetQueries({ queryKey: quoteListKey(entry.company.code) });
    entry.onSaved(quote);
  } catch (error) {
    const messages = { invalid: entry.t("tord.invalid"), other: entry.t("tord.uncertain") };
    entry.setFailure(requestFailure(entry.t, error, command.lines, messages));
  } finally {
    entry.setWorking(null);
  }
}

export function bindQuoteCommands(entry: QuoteEntryContext) {
  return {
    edit: (change: Partial<QuoteDraft>) => edit(entry, change),
    editLine: (index: number, field: LineField, value: string) =>
      edit(entry, { lines: withLineValue(entry.draft.lines, index, field, value) }),
    addLine: () => edit(entry, { lines: withAddedLine(entry.draft.lines) }),
    removeLine: (lineId: string) => removeLine(entry, lineId),
    discard: () => discard(entry),
    preview: () => preview(entry),
    save: (event: FormEvent) => save(entry, event),
  };
}
export type QuoteCommands = ReturnType<typeof bindQuoteCommands>;
