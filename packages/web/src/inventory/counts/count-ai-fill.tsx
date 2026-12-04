import { label, type Language } from "../../ui/index.ts";
import { AiFillBars, useAiHandoff } from "../../ai-fill.tsx";
import { useInvoiceLeaveGuard } from "../../trade-invoices/use-invoice-leave-guard.ts";
import { type Draft, loadDraft, newDraft } from "./count-draft.ts";

const replaceText = {
  zh: "用 AI 候选替换当前盘点草稿？",
  en: "Replace the current count draft with the AI candidate?",
} as const;

/** A saved draft with lines or a note would be lost by the fill; an empty one would not. */
function keepsSaved(company: string, language: Language) {
  const saved = loadDraft(company);
  const worth = saved !== null && (saved.lines.length > 0 || saved.note !== "");
  return worth && !window.confirm(replaceText[language]);
}

/**
 * AI-11 (D881): fills a new count draft from the command bar hand-off (rules in ai-fill.tsx).
 * Names and books come from the entry's own book reads; nothing is submitted. Loaded lazily
 * (D837). The leave guard covers the AI-filled draft until it is submitted or left.
 */
export default function CountAiFill(props: {
  company: string;
  language: Language;
  /** The id of the draft being entered, or null when none is open. */
  current: string | null;
  open: (draft: Draft) => void;
}) {
  const { company, language } = props;
  const { filled, notice } = useAiHandoff("inventoryCounts", company, {
    locked: () => false,
    fill: ({ countDate, lines }) => {
      if (keepsSaved(company, language)) return null;
      const draft = newDraft(
        countDate,
        lines.map(({ product, countedQuantity }) => ({
          product,
          name: "",
          book: null,
          counted: countedQuantity,
          surplusCost: "",
        })),
      );
      props.open(draft);
      return draft.countId;
    },
  });
  const aiFilled = filled !== null && props.current === filled;
  useInvoiceLeaveGuard({ busy: false, unsaved: aiFilled }, label(language, "trade.leaveConfirm"));
  return <AiFillBars notice={notice} aiFilled={aiFilled} language={language} />;
}
