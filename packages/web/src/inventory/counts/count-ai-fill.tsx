import { label, type Language } from "../../ui/index.ts";
import { AiFillBars, useAiHandoff } from "../../ai-fill.tsx";
import { useEffect } from "react";
import { mayLeaveGuarded } from "../../leave-guard-history.ts";
import { useInvoiceLeaveGuard } from "../../trade-invoices/use-invoice-leave-guard.ts";
import { countsLeave } from "./count-tabs.tsx";
import type { Draft } from "./count-draft.ts";
import type { CountTools } from "./counts-view.tsx";

const replaceText = {
  zh: "用 AI 候选替换当前盘点草稿？",
  en: "Replace the current count draft with the AI candidate?",
} as const;

type Stock = Awaited<ReturnType<CountTools["readOnHand"]>>;

/** The candidate's lines with their names and books on the count date (unknown when unlisted). */
const linesOf = (lines: { product: string; countedQuantity: string }[], stock: Stock) => {
  const rows = new Map(stock.map((row) => [row.product, row]));
  return lines.map(({ product, countedQuantity }) => ({
    product,
    name: rows.get(product)?.name ?? "",
    book: rows.get(product)?.quantityMicros ?? null,
    counted: countedQuantity,
    surplusCost: "",
  }));
};

/** A saved draft with lines or a note would be lost by the fill; an empty one would not. */
function keepsSaved(saved: Draft | null, language: Language) {
  const worth = saved !== null && (saved.lines.length > 0 || saved.note !== "");
  return worth && !window.confirm(replaceText[language]);
}

/**
 * AI-11 (D881): fills a new count draft from the command bar hand-off (rules in ai-fill.tsx).
 * The draft opens once its names and books on the count date are read (unknown if the read fails);
 * nothing is submitted. Loaded lazily (D837), only once a count hand-off is pending. The leave
 * guard covers the AI-filled draft until it is submitted or left.
 */
export default function CountAiFill(props: {
  company: string;
  language: Language;
  /** The id of the draft being entered, or null when none is open. */
  current: string | null;
  open: (draft: Draft) => void;
  /** The counts view's draft and book functions, passed in so this chunk imports none of them. */
  tools: CountTools;
}) {
  const { company, language, tools } = props;
  useEffect(() => {
    countsLeave.mayLeave = mayLeaveGuarded;
    return () => {
      countsLeave.mayLeave = () => true;
    };
  }, []);
  const { filled, notice } = useAiHandoff("inventoryCounts", company, {
    locked: () => false,
    fill: ({ countDate, lines }) => {
      if (keepsSaved(tools.loadDraft(company), language)) return null;
      const draft = tools.newDraft(countDate);
      void tools
        .readOnHand(company, countDate)
        .catch(() => [])
        .then((stock) => props.open({ ...draft, lines: linesOf(lines, stock) }));
      return draft.countId;
    },
  });
  const aiFilled = filled !== null && props.current === filled;
  useInvoiceLeaveGuard({ busy: false, unsaved: aiFilled }, label(language, "trade.leaveConfirm"));
  return <AiFillBars notice={notice} aiFilled={aiFilled} language={language} />;
}
