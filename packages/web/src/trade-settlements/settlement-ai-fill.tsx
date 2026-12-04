import type { Language } from "../ui/index.ts";
import { AiFillBars, useAiHandoff } from "../ai-fill.tsx";
import { changeCommand, type SettlementContext } from "./settlement-commands.ts";

const replaceText = {
  zh: "用 AI 候选替换当前核销草稿？",
  en: "Replace the current settlement draft with the AI candidate?",
} as const;

/**
 * AI-13 (D906): fills the settlement draft from the command bar hand-off (rules in ai-fill.tsx),
 * under a new payment id; nothing is previewed or saved. A draft with items is replaced only once
 * the user confirms; cancelling keeps it and drops the candidate. Loaded lazily (D837), only once a
 * settlement hand-off is pending. The page's own leave guard covers the filled draft.
 */
export default function SettlementAiFill(props: { entry: SettlementContext; language: Language }) {
  const { entry, language } = props;
  const { filled, notice } = useAiHandoff("tradeSettlements", entry.company.code, {
    locked: () => entry.locked,
    fill: ({ command }) => {
      if (entry.command.items.length > 0 && !window.confirm(replaceText[language])) return null;
      const paymentId = crypto.randomUUID();
      changeCommand(entry, { ...command, paymentId });
      return paymentId;
    },
  });
  const aiFilled = filled !== null && entry.command.paymentId === filled;
  return <AiFillBars notice={notice} aiFilled={aiFilled} language={language} />;
}
