import type { AccountDto, CompanyDto } from "@erp/core/contracts/master-data";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { RowPanelNote, rowPanelWords } from "../ai-interpret/row-panel-note.tsx";
import type { RowPanel, RowSlot } from "../ai-interpret/use-row-panel.ts";
import type { Language } from "../ui/index.ts";

export const accountInterpretWords = {
  zh: {
    ...rowPanelWords.zh,
    name: (code: string) => `解读科目 ${code}`,
    changed: "科目已更新，请重新解读",
  },
  en: {
    ...rowPanelWords.en,
    name: (code: string) => `Explain account ${code}`,
    changed: "The account has changed; interpret again",
  },
} as const;

/**
 * AI-27 (D1104 ⑤): a row's ✦. Keyed by company and code, never revision, so a saved edit keeps
 * the panel and marks it outdated instead. While a panel is open the other rows say why they wait,
 * and while it sends its own row waits too (S57 rule 12); the panel's Cancel and Esc still work.
 */
export function AccountInterpret({
  company,
  account,
  teaching,
  language,
  slot: { report, toggle, waiting },
}: {
  company: CompanyDto;
  account: AccountDto;
  teaching: boolean;
  language: Language;
  slot: RowSlot;
}) {
  const words = accountInterpretWords[language];
  const { code, revision } = account;
  const wait = waiting(code);
  const blocked = wait && words[wait];
  return (
    <InterpretButton
      key={`${company.code}:${code}`}
      target={{
        company: company.code,
        month: `${company.year}-01`,
        scope: { kind: "chartAccount", code, revision },
      }}
      teaching={teaching}
      language={language}
      label={words.open}
      ariaLabel={words.name(code)}
      blocked={blocked}
      onPanel={report(code)}
      onToggle={toggle(code)}
    />
  );
}

/** The privacy line and the outdated hint above the chart (D1104 ⑥). */
export function AccountInterpretNote({
  panel,
  rows,
  language,
}: {
  panel: RowPanel;
  rows: readonly AccountDto[];
  language: Language;
}) {
  const { changed } = accountInterpretWords[language];
  return <RowPanelNote {...{ panel, rows, language, changed }} kind="chartAccount" />;
}
