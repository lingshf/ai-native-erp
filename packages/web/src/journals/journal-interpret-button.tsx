// AI-14 (D981): the posted journal's ✦ button, lazily loaded by `PostedJournalDetail` so the
// journals route adds no first-screen preload entry (D454) and `InterpretButton` keeps its
// minified export for every other importer.
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { Language } from "../ui/index.ts";

type Props = {
  company: string;
  journalId: string;
  date: string;
  teaching: boolean;
  language: Language;
};

export default function JournalInterpretButton({
  company,
  journalId,
  date,
  teaching,
  language,
}: Props) {
  return (
    <InterpretButton
      target={{ company, month: date.slice(0, 7), scope: { kind: "journalEntry", journalId } }}
      teaching={teaching}
      language={language}
    />
  );
}
