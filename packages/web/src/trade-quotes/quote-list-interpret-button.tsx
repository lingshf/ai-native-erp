// AI-20 (D1032): the quote list's ✦ button, lazily loaded by `QuoteList` so the quotes route only
// adds the entry (D454). The list has no filter and paging only limits the table, so the request
// is the same before and after "Load more": the whole list, dated on the server's business day.
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { Language } from "../ui/index.ts";
import { thisMonth } from "../ui/this-month.ts";

const labels = { zh: "AI 解读当前列表", en: "Interpret this list" } as const;
const scope = { kind: "tradeQuoteList" } as const;

type Props = { company: string; teaching: boolean; language: Language };

export default function QuoteListInterpretButton({ company, teaching, language }: Props) {
  return (
    <InterpretButton
      target={{ company, month: thisMonth(), scope }}
      teaching={teaching}
      language={language}
      label={labels[language]}
    />
  );
}
