// AI-17 (D1012): the sales quote's ✦ button, lazily loaded by `QuoteView` so the quotes route
// adds no first-screen preload entry (D454) and `InterpretButton` keeps its minified export for
// every other importer.
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { Language } from "../ui/index.ts";

const labels = { zh: "AI 解读这张报价", en: "Interpret this quote" } as const;

type Props = {
  company: string;
  quoteId: string;
  quoteDate: string;
  teaching: boolean;
  language: Language;
};

export default function QuoteInterpretButton({
  company,
  quoteId,
  quoteDate,
  teaching,
  language,
}: Props) {
  return (
    <InterpretButton
      target={{ company, month: quoteDate.slice(0, 7), scope: { kind: "tradeQuote", quoteId } }}
      teaching={teaching}
      language={language}
      label={labels[language]}
    />
  );
}
