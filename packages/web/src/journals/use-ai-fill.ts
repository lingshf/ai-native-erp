import { useEffect, useRef, useState } from "react";
import type { Language } from "../ui/index.ts";
import { takeAiHandoff, watchAiHandoff } from "../ai-handoff.ts";
import { useInvoiceLeaveGuard } from "../trade-invoices/use-invoice-leave-guard.ts";
import { adoptDraft, type JournalContext } from "./journal-commands.ts";

const text = {
  zh: {
    filled: "✦ 这些内容由 AI 填写，请核对后保存",
    foreign: "AI 内容属于另一家公司，已丢弃。",
  },
  en: {
    filled: "✦ AI filled this in. Review it, then save.",
    foreign: "The AI content belongs to another company and was discarded.",
  },
} as const;

/**
 * AI-02 (D851): fills a new unsaved journal from the command bar hand-off. On mount it takes any
 * pending hand-off (another company's is discarded with a notice); while mounted it takes only this
 * company's, since a company switch remounts the page. The leave guard covers the AI-filled draft
 * until it is saved; replacing other unsaved input asks first.
 */
export function useAiFill(journal: JournalContext, language: Language, leave: string) {
  const [filled, setFilled] = useState<string | null>(null),
    [foreign, setForeign] = useState(false);
  const latest = useRef(journal);
  latest.current = journal;
  useEffect(() => {
    const apply = (mounting: boolean) => {
      const current = latest.current,
        own = current.company.code;
      const value = takeAiHandoff("journals", (item) => mounting || item.company === own);
      if (!value) return;
      setForeign(value.company !== own);
      if (value.company !== own) return;
      if ((current.dirty || current.busy) && !window.confirm(leave)) return;
      adoptDraft(current, value.draft);
      setFilled(value.draft.id);
    };
    apply(true);
    return watchAiHandoff(() => apply(false));
  }, [leave]);
  const aiFilled = filled !== null && journal.draft?.id === filled && journal.dirty;
  useInvoiceLeaveGuard({ busy: false, unsaved: aiFilled }, leave);
  return { aiFilled, foreign, text: text[language] };
}
