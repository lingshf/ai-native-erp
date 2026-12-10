import type { DimensionDto } from "@erp/core/contracts/dimensions";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { RowPanelNote, rowPanelWords } from "../ai-interpret/row-panel-note.tsx";
import type { RowPanel, RowSlot } from "../ai-interpret/use-row-panel.ts";
import type { Language } from "../ui/index.ts";

export const dimensionInterpretWords = {
  zh: {
    ...rowPanelWords.zh,
    name: (code: string) => `解读 ${code}`,
    changed: "配置已更新，请重新解读",
  },
  en: {
    ...rowPanelWords.en,
    name: (code: string) => `Explain ${code}`,
    changed: "The configuration has changed; interpret again",
  },
} as const;

/** Only a value row names its parent dimension; a balance row's `dimension` is its own rule. */
function parentOf(row: DimensionDto) {
  return row.kind === "value" ? row.dimension : undefined;
}

/**
 * AI-29 (D1121 ⑤): a configuration row's ✦ beside Edit. Keyed by company, kind, parent dimension
 * and code, never revision, so a saved edit keeps the panel and marks it outdated instead. While a
 * panel is open the other rows say why they wait, and while it sends its own row waits too.
 */
export function DimensionInterpret({
  company,
  row,
  teaching,
  language,
  slot: { report, toggle, waiting },
}: {
  company: CompanyDto;
  row: DimensionDto;
  teaching: boolean;
  language: Language;
  slot: RowSlot;
}) {
  const words = dimensionInterpretWords[language];
  const { kind, code, revision } = row;
  const dimension = parentOf(row);
  const wait = waiting(code);
  const blocked = wait && words[wait];
  return (
    <InterpretButton
      key={`${company.code}:${kind}:${dimension ?? ""}:${code}`}
      target={{
        company: company.code,
        month: `${company.year}-01`,
        scope: { kind: "dimensionConfig", configKind: kind, code, dimension, revision },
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

/** The privacy line and the outdated hint above the list (D1121 ⑤). */
export function DimensionInterpretNote({
  panel,
  rows,
  language,
}: {
  panel: RowPanel;
  rows: readonly DimensionDto[];
  language: Language;
}) {
  const { changed } = dimensionInterpretWords[language];
  return <RowPanelNote {...{ panel, rows, language, changed }} kind="dimensionConfig" />;
}
