import { useState } from "react";
import type { AccountDto, CompanyDto } from "@erp/core/contracts/master-data";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
import { MessageBar } from "../ui/components/index.tsx";
import type { Language } from "../ui/index.ts";

export const accountInterpretWords = {
  zh: {
    open: "解读",
    name: (code: string) => `解读科目 ${code}`,
    other: "先收起当前解读",
    busy: "正在解读",
    changed: "科目已更新，请重新解读",
    privacy: "打开面板不发送；提交时发送给 AI",
  },
  en: {
    open: "Explain",
    name: (code: string) => `Explain account ${code}`,
    other: "Collapse the open interpretation first",
    busy: "Interpreting",
    changed: "The account has changed; interpret again",
    privacy: "Opening the panel sends nothing; Send shares with AI",
  },
} as const;

/** AI-27 (D1104 ⑤): the one open row panel and its last D1106 report; null when none is open. */
export type RowPanel = { readonly code: string; readonly state: PanelState } | null;

/** The page's single panel slot: a row's report opens it, and only that row's close clears it. */
export function useRowPanel() {
  const [panel, setPanel] = useState<RowPanel>(null);
  const report = (code: string) => (state: PanelState) =>
    setPanel((current) => (state.open ? { code, state } : current?.code === code ? null : current));
  return { panel, report };
}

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
  panel,
  report,
}: {
  company: CompanyDto;
  account: AccountDto;
  teaching: boolean;
  language: Language;
  panel: RowPanel;
  report: (code: string) => (state: PanelState) => void;
}) {
  const words = accountInterpretWords[language];
  const { code, revision } = account;
  const blocked = !panel
    ? undefined
    : panel.code !== code
      ? words.other
      : panel.state.pending
        ? words.busy
        : undefined;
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
    />
  );
}

/**
 * The privacy line (the panel disclosure's opening clause, word for word) and the outdated hint:
 * shown while the answer's revision differs from the open row's current one (D1104 ⑥).
 */
export function AccountInterpretNote({
  panel,
  rows,
  language,
}: {
  panel: RowPanel;
  rows: readonly AccountDto[];
  language: Language;
}) {
  const words = accountInterpretWords[language];
  const answered = panel?.state.answered?.scope;
  const current = rows.find((row) => row.code === panel?.code);
  const outdated =
    answered?.kind === "chartAccount" && current && answered.revision !== current.revision;
  return (
    <>
      <small className="acct-interpret-privacy">{words.privacy}</small>
      {outdated && (
        <MessageBar tone="warning" role="status">
          {words.changed}
        </MessageBar>
      )}
    </>
  );
}
