import { MessageBar } from "../ui/components/index.tsx";
import type { Language } from "../ui/index.ts";
import type { RowPanel } from "./use-row-panel.ts";

/** D1104 ⑤, D1123: the words every list row's ✦ shares; `privacy` opens the panel's disclosure. */
export const rowPanelWords = {
  zh: {
    open: "解读",
    other: "先收起当前解读",
    busy: "正在解读",
    privacy: "打开面板不发送；提交时发送给 AI",
  },
  en: {
    open: "Explain",
    other: "Collapse the open interpretation first",
    busy: "Interpreting",
    privacy: "Opening the panel sends nothing; Send shares with AI",
  },
} as const;

/** The row scopes whose answer records the revision it read. */
type RevisionedKind = "chartAccount" | "dimensionConfig";
type Revisioned = { readonly code: string; readonly revision: number };

function answeredRevision(panel: RowPanel, kind: RevisionedKind) {
  const scope = panel?.state.answered?.scope;
  if (scope?.kind !== "chartAccount" && scope?.kind !== "dimensionConfig") return undefined;
  return scope.kind === kind ? scope.revision : undefined;
}

/**
 * The privacy line (the panel disclosure's opening clause, word for word) and the outdated hint:
 * shown only while the answer's revision differs from the open row's current one (D1104 ⑥, D1121 ⑤).
 */
export function RowPanelNote({
  panel,
  rows,
  kind,
  changed,
  language,
}: {
  panel: RowPanel;
  rows: readonly Revisioned[];
  kind: RevisionedKind;
  changed: string;
  language: Language;
}) {
  const answered = answeredRevision(panel, kind);
  const current = rows.find((row) => row.code === panel?.key);
  const outdated = answered !== undefined && current && answered !== current.revision;
  return (
    <>
      <small className="acct-builtin" style={{ display: "block", padding: "8px 12px" }}>
        {rowPanelWords[language].privacy}
      </small>
      {outdated && (
        <MessageBar tone="warning" role="status">
          {changed}
        </MessageBar>
      )}
    </>
  );
}
