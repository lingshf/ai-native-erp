import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { BankLineStatus } from "@erp/core/contracts/bank-matching";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Language } from "../ui/labels.ts";
import { type StatementDetail, postAutoMatch, postUnmatch } from "./bank-api.ts";
import type { BankText } from "./bank-labels.ts";
import { ActionError, useStatementRefresh } from "./bank-shared.tsx";
import { LinesTable } from "./lines-table.tsx";
import { LineActions, LineDialog, type OpenedLine } from "./line-actions.tsx";

// FG26-B §5, C §6, §11: the detail's lines with their match state, [Auto-match], and each line's
// actions while the statement is open.

type Shown = { t: BankText; language: Language };
type Props = Shown & { company: string; statement: StatementDetail };

const statusIcons: Record<BankLineStatus, string> = {
  matched: "✓ ",
  pending: "◌ ",
  ambiguous: "? ",
  contended: "⇄ ",
  noCandidate: "– ",
  invalidated: "⚠ ",
};

/** A line's match state in text and an icon, never colour alone. */
function LineStatus({ status, t }: { status: BankLineStatus; t: BankText }) {
  return (
    <span className={`bank-line-${status}`}>
      <span aria-hidden="true">{statusIcons[status]}</span>
      {t(`bankStatement.line.${status}`)}
    </span>
  );
}

function AutoMatch({ company, statement, t, refresh }: Props & { refresh: () => unknown }) {
  const matching = useMutation({
    mutationFn: () => postAutoMatch(company, statement.id),
    onSuccess: refresh,
  });
  const result = matching.data;
  return (
    <div className="bank-auto-match">
      <button
        type="button"
        className="btn btn-primary"
        disabled={matching.isPending}
        onClick={() => matching.mutate()}
      >
        {t("bankStatement.autoMatch")}
      </button>
      {result && (
        <MessageBar tone="info" role="status">
          {t("bankStatement.autoMatchResult", {
            matched: result.matched,
            ambiguous: result.ambiguous.length,
            contended: result.contended.length,
          })}
        </MessageBar>
      )}
      <ActionError error={matching.error} retry={() => matching.mutate()} t={t} />
    </div>
  );
}

export function MatchedLines(props: Props) {
  const { company, statement, t, language } = props;
  const refresh = useStatementRefresh(company, statement);
  const [opened, setOpened] = useState<OpenedLine>();
  const unmatching = useMutation({
    mutationFn: (matchId: string) => postUnmatch(company, matchId),
    onSuccess: refresh,
  });
  const open = statement.status === "open";
  return (
    <>
      {open && <AutoMatch {...props} refresh={refresh} />}
      <ActionError
        error={unmatching.error}
        retry={() => unmatching.variables && unmatching.mutate(unmatching.variables)}
        t={t}
      />
      <LinesTable
        lines={statement.lines}
        caption={t("bankStatement.lines")}
        t={t}
        language={language}
        matchCells={(line) => [
          <LineStatus key="status" status={line.status} t={t} />,
          open ? (
            <LineActions
              key="actions"
              line={line}
              onOpen={setOpened}
              onUnmatch={(matchId) => unmatching.mutate(matchId)}
              unmatching={unmatching.isPending}
              t={t}
            />
          ) : null,
        ]}
      />
      {opened && (
        <LineDialog
          key={`${opened.action}:${opened.line.lineNo}`}
          opened={opened}
          company={company}
          statementId={statement.id}
          t={t}
          language={language}
          onClose={() => setOpened(undefined)}
          onDone={() => {
            setOpened(undefined);
            void refresh();
          }}
        />
      )}
    </>
  );
}
