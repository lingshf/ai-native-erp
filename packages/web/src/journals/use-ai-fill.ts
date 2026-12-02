import { useAiHandoff } from "../ai-fill.tsx";
import { useInvoiceLeaveGuard } from "../trade-invoices/use-invoice-leave-guard.ts";
import { adoptDraft, type JournalContext } from "./journal-commands.ts";

/**
 * AI-02 (D851): fills a new unsaved journal from the command bar hand-off (rules in ai-fill.tsx).
 * The leave guard covers the AI-filled draft until it is saved; replacing other unsaved input asks
 * first.
 */
export function useAiFill(journal: JournalContext, leave: string) {
  const { filled, notice } = useAiHandoff("journals", journal.company.code, {
    locked: () => false,
    fill: ({ draft }) => {
      if ((journal.dirty || journal.busy) && !window.confirm(leave)) return null;
      adoptDraft(journal, draft);
      return draft.id;
    },
  });
  const aiFilled = filled !== null && journal.draft?.id === filled && journal.dirty;
  useInvoiceLeaveGuard({ busy: false, unsaved: aiFilled }, leave);
  return { aiFilled, notice };
}
