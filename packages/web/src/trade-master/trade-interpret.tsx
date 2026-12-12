import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { TradeDto } from "@erp/core/contracts/trade-master";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { rowPanelWords } from "../ai-interpret/row-panel-note.tsx";
import type { RowPanel, RowSlot } from "../ai-interpret/use-row-panel.ts";
import { MessageBar } from "../ui/components/index.tsx";
import type { Language } from "../ui/index.ts";

export const tradeInterpretWords = {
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

/** What a row's ✦ needs: the company, the page's preferences and the list's one panel slot. */
export type TradeInterpretRow = {
  company: CompanyDto;
  teaching: boolean;
  language: Language;
  slot: RowSlot;
};

/**
 * AI-31 (D1167 ④): a trade master-data row's ✦ beside Edit. Keyed by company, kind and code, never
 * revision, so a saved edit keeps the panel and marks it outdated instead. While a panel is open
 * the other rows say why they wait, and while it sends its own row waits too.
 */
export function TradeInterpret({
  row,
  company,
  teaching,
  language,
  slot: { report, toggle, waiting },
}: TradeInterpretRow & { row: TradeDto }) {
  const words = tradeInterpretWords[language];
  const { kind, code, revision } = row;
  const wait = waiting(code);
  return (
    <InterpretButton
      key={`${company.code}:${kind}:${code}`}
      target={{
        company: company.code,
        month: `${company.year}-01`,
        scope: { kind: "tradeConfig", configKind: kind, code, revision },
      }}
      teaching={teaching}
      language={language}
      label={words.open}
      ariaLabel={words.name(code)}
      blocked={wait && words[wait]}
      onPanel={report(code)}
      onToggle={toggle(code)}
    />
  );
}

/** The revision the open panel's answer read, when it answered a trade row. */
function answeredRevision(panel: RowPanel) {
  const scope = panel?.state.answered?.scope;
  return scope?.kind === "tradeConfig" ? scope.revision : undefined;
}

/**
 * The privacy line (the panel disclosure's opening clause, word for word) and the outdated hint,
 * shown only while the answer's revision differs from the open row's current one (D1167 ④).
 */
export function TradeInterpretNote({
  panel,
  rows,
  language,
}: {
  panel: RowPanel;
  rows: readonly TradeDto[];
  language: Language;
}) {
  const words = tradeInterpretWords[language];
  const answered = answeredRevision(panel);
  const current = rows.find((row) => row.code === panel?.key);
  const outdated = answered !== undefined && current && answered !== current.revision;
  return (
    <>
      <small className="acct-builtin" style={{ display: "block", padding: "8px 12px" }}>
        {words.privacy}
      </small>
      {outdated && (
        <MessageBar tone="warning" role="status">
          {words.changed}
        </MessageBar>
      )}
    </>
  );
}
