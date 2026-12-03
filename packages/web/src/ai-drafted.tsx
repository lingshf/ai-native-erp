import { useId } from "react";
import type { Language } from "./ui/index.ts";
import "./ai-drafted.css";

// AI-10 (D870): kept out of ui/ai-labels.ts, which is spread into the first screen's label table.
const text = {
  zh: { name: "AI 起草", tip: "由 AI 候选填入，经你核对后保存" },
  en: { name: "AI drafted", tip: "Filled from an AI candidate and saved after your review" },
} as const;

/**
 * AI-10 (D870): the user-reported "AI drafted" label: a ✦ in a list's document number cell
 * (`mark`), otherwise a badge beside a document title whose tip Tab shows. Loaded lazily, like
 * ai-fill.tsx (D837), so the first screen's preload map stays ±0 (D454).
 */
export default function AiDrafted({ language, mark }: { language: Language; mark?: boolean }) {
  const tip = useId();
  const words = text[language];
  if (mark)
    return (
      <span className="ai-drafted-mark" role="img" aria-label={words.name}>
        ✦
      </span>
    );
  return (
    <span className="ai-drafted">
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: AC9 — the badge's tip must be reachable by Tab. */}
      <span tabIndex={0} role="img" aria-label={words.name} aria-describedby={tip}>
        ✦ {words.name}
      </span>
      <span id={tip} role="tooltip">
        {words.tip}
      </span>
    </span>
  );
}
