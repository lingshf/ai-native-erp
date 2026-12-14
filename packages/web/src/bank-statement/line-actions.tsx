import type { DetailLine } from "./bank-api.ts";
import type { BankText } from "./bank-labels.ts";
import { AdjustmentDialog } from "./adjustment-dialog.tsx";
import type { Shown } from "./match-candidate-table.tsx";
import { MatchDialog } from "./match-dialog.tsx";
import { ReverseDialog } from "./reverse-dialog.tsx";

// FG26-B §5 and C §6, §11: what an open statement's line offers. A line whose BANK adjustment or
// correction still stands offers only [Reverse adjustment]: no other match may join it (§6); a
// matched line offers [Unmatch]; any other line [Choose entry], [Adjust] and [Correct].

export type LineAction = "match" | "adjust" | "correct" | "reverse";
export interface OpenedLine {
  readonly action: LineAction;
  readonly line: DetailLine;
}

const opening: readonly {
  action: Exclude<LineAction, "reverse">;
  key: "chooseEntry" | "adjust" | "correct";
}[] = [
  { action: "match", key: "chooseEntry" },
  { action: "adjust", key: "adjust" },
  { action: "correct", key: "correct" },
];

export function LineActions({
  line,
  onOpen,
  onUnmatch,
  unmatching,
  t,
}: {
  line: DetailLine;
  onOpen: (opened: OpenedLine) => void;
  onUnmatch: (matchId: string) => void;
  unmatching: boolean;
  t: BankText;
}) {
  const { lineNo, match } = line;
  if (line.adjustments.length > 0)
    return (
      <button
        type="button"
        className="btn btn-secondary"
        aria-label={t("bankStatement.reverseLine", { line: lineNo })}
        onClick={() => onOpen({ action: "reverse", line })}
      >
        {t("bankStatement.reverse")}
      </button>
    );
  if (line.status === "matched" && match)
    return (
      <button
        type="button"
        className="btn btn-secondary"
        aria-label={t("bankStatement.unmatchLine", { line: lineNo })}
        disabled={unmatching}
        onClick={() => onUnmatch(match.id)}
      >
        {t("bankStatement.unmatch")}
      </button>
    );
  return (
    <div className="bank-line-actions">
      {opening.map(({ action, key }) => (
        <button
          key={action}
          type="button"
          className="btn btn-secondary"
          aria-label={t(`bankStatement.${key}Line`, { line: lineNo })}
          onClick={() => onOpen({ action, line })}
        >
          {t(`bankStatement.${key}`)}
        </button>
      ))}
    </div>
  );
}

/** The dialog the opened action needs; `onDone` closes it and refreshes the statement. */
export function LineDialog({
  opened: { action, line },
  company,
  statementId,
  onClose,
  onDone,
  ...shown
}: Shown & {
  opened: OpenedLine;
  company: string;
  statementId: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const common = { company, statementId, line, onClose, ...shown };
  switch (action) {
    case "match":
      return <MatchDialog {...common} onMatched={onDone} />;
    case "adjust":
    case "correct":
      return <AdjustmentDialog {...common} mode={action} onPosted={onDone} />;
    case "reverse":
      return (
        <ReverseDialog
          company={company}
          adjustmentId={line.adjustments[0] ?? ""}
          lineNo={line.lineNo}
          onClose={onClose}
          onPosted={onDone}
          {...shown}
        />
      );
  }
}
