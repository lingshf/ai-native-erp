import { label, type Language } from "../../ui/index.ts";
import { AiFillBars, useAiHandoff } from "../../ai-fill.tsx";
import { useEffect, useRef, useState } from "react";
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
  // The AI draft's id, set only once a candidate opens: a pending or cancelled one keeps the bar.
  const [aiDraft, setAiDraft] = useState<string | null>(null);
  // The company this fill still serves; null once unmounted, so a late read opens nothing.
  const live = useRef<string | null>(company);
  useEffect(() => {
    live.current = company;
    countsLeave.mayLeave = mayLeaveGuarded;
    return () => {
      live.current = null;
      countsLeave.mayLeave = () => true;
    };
  }, [company]);
  const { notice } = useAiHandoff("inventoryCounts", company, {
    locked: () => false,
    fill: ({ countDate, lines }) => {
      const before = tools.loadDraft(company);
      if (keepsSaved(before, language)) return null;
      const draft = tools.newDraft(countDate);
      void tools
        .readOnHand(company, countDate)
        .catch(() => [])
        .then((stock) => {
          // The user may have entered a draft while the books were read: ask again before replacing.
          const now = tools.loadDraft(company);
          if (live.current !== company) return;
          if (JSON.stringify(now) !== JSON.stringify(before) && keepsSaved(now, language)) return;
          props.open({ ...draft, lines: linesOf(lines, stock) });
          setAiDraft(draft.countId);
        });
      return null;
    },
  });
  const aiFilled = aiDraft !== null && props.current === aiDraft;
  useInvoiceLeaveGuard({ busy: false, unsaved: aiFilled }, label(language, "trade.leaveConfirm"));
  return <AiFillBars notice={notice} aiFilled={aiFilled} language={language} />;
}
