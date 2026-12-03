import type { Language } from "../ui/index.ts";
import { AiFillBars, useAiHandoff } from "../ai-fill.tsx";
import { useInvoiceLeaveGuard } from "../trade-invoices/use-invoice-leave-guard.ts";
import { adoptDraft, type JournalContext } from "./journal-commands.ts";

/**
 * AI-02 / AI-03 (D851, D853): fills a new unsaved journal from the command bar hand-off (rules in
 * ai-fill.tsx) and shows its bars. Loaded lazily (D837). The leave guard covers the AI-filled
 * draft until it is saved; replacing other unsaved input asks first.
 */
export default function JournalAiFill(props: {
  journal: JournalContext;
  leave: string;
  language: Language;
}) {
  const { journal, leave } = props;
  const { filled, notice } = useAiHandoff("journals", journal.company.code, {
    locked: () => false,
    fill: ({ draft }) => {
      if ((journal.dirty || journal.busy) && !window.confirm(leave)) return null;
      adoptDraft(journal, draft);
      journal.setAiOrigin(draft.id);
      return draft.id;
    },
  });
  const aiFilled = filled !== null && journal.draft?.id === filled && journal.dirty;
  useInvoiceLeaveGuard({ busy: false, unsaved: aiFilled }, leave);
  return <AiFillBars notice={notice} aiFilled={aiFilled} language={props.language} />;
}
