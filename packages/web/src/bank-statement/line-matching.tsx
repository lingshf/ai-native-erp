import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { BankLineStatus } from "@erp/core/contracts/bank-matching";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Language } from "../ui/labels.ts";
import {
  type DetailLine,
  type StatementDetail,
  bankKeys,
  postAutoMatch,
  postUnmatch,
} from "./bank-api.ts";
import type { BankText } from "./bank-labels.ts";
import { ActionError } from "./bank-shared.tsx";
import { LinesTable } from "./lines-table.tsx";
import { MatchDialog } from "./match-dialog.tsx";

// FG26-B §5, §11: the detail's lines with their match state, [Auto-match], and per line
// [Choose entry] or [Unmatch] while the statement is open.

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

/** Matching changes the lines, every line's candidates and the reconciliation. */
function useMatchRefresh(company: string, id: string) {
  const client = useQueryClient();
  return () =>
    Promise.all(
      [
        bankKeys.statement(company, id),
        bankKeys.reconciliation(company, id),
        bankKeys.candidatesOf(company, id),
      ].map((queryKey) => client.invalidateQueries({ queryKey })),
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
  const refresh = useMatchRefresh(company, statement.id);
  const [choosing, setChoosing] = useState<DetailLine>();
  const unmatching = useMutation({
    mutationFn: (matchId: string) => postUnmatch(company, matchId),
    onSuccess: refresh,
  });
  const open = statement.status === "open";
  const actions = (line: DetailLine) => {
    if (!open) return null;
    const { match } = line;
    if (line.status === "matched" && match)
      return (
        <button
          type="button"
          className="btn btn-secondary"
          aria-label={t("bankStatement.unmatchLine", { line: line.lineNo })}
          disabled={unmatching.isPending}
          onClick={() => unmatching.mutate(match.id)}
        >
          {t("bankStatement.unmatch")}
        </button>
      );
    return (
      <button
        type="button"
        className="btn btn-secondary"
        aria-label={t("bankStatement.chooseEntryLine", { line: line.lineNo })}
        onClick={() => setChoosing(line)}
      >
        {t("bankStatement.chooseEntry")}
      </button>
    );
  };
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
          actions(line),
        ]}
      />
      {choosing && (
        <MatchDialog
          company={company}
          statementId={statement.id}
          line={choosing}
          t={t}
          language={language}
          onClose={() => setChoosing(undefined)}
          onMatched={() => {
            setChoosing(undefined);
            void refresh();
          }}
        />
      )}
    </>
  );
}
