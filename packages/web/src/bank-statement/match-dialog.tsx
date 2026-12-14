import { useInfiniteQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useModalDialog } from "../inventory/use-modal-dialog.ts";
import { decimalText } from "../management/page-text.ts";
import { MessageBar } from "../ui/components/message-bar.tsx";
import {
  type Candidate,
  type DetailLine,
  bankKeys,
  fetchCandidates,
  postMatch,
} from "./bank-api.ts";
import type { BankText } from "./bank-labels.ts";
import { ActionError, LoadFailed, LoadMore } from "./bank-shared.tsx";
import { CandidateTable, type Judged, type Shown } from "./match-candidate-table.tsx";
import { dateGap } from "./match-judgment.ts";

// FG26-B §5, §11: [Choose entry] — a line's candidates nearest date first, a page at a time; one
// beyond the auto-match window needs [Confirm cross-period match] ticked before [Match] or
// [Retry] sends it.

export const keyOf = (candidate: Candidate) => `${candidate.entryId}:${candidate.journalLineNo}`;

/** The chosen candidate's cross-period warning and tick box, when its gap needs them. */
export function CrossPeriod({
  warning,
  ticked,
  onTick,
  locked,
  t,
}: {
  warning: string;
  ticked: boolean;
  onTick: (ticked: boolean) => void;
  locked: boolean;
  t: BankText;
}) {
  return (
    <MessageBar tone="warning">
      <p>{warning}</p>
      <label>
        <input
          type="checkbox"
          checked={ticked}
          disabled={locked}
          onChange={(event) => onTick(event.target.checked)}
        />
        {t("bankStatement.match.confirmCrossPeriod")}
      </label>
    </MessageBar>
  );
}

/**
 * A line's candidates, the pages loaded so far, each judged once (rule 33): equal in amount for a
 * match, one cent away for a correction (FG26-C §6).
 */
export function useJudgedCandidates(
  company: string,
  id: string,
  lineNo: number,
  t: BankText,
  amount: "equal" | "cent" = "equal",
) {
  const candidates = useInfiniteQuery({
    queryKey: (amount === "cent" ? bankKeys.centCandidates : bankKeys.candidates)(
      company,
      id,
      lineNo,
    ),
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) =>
      fetchCandidates(company, { id, lineNo }, pageParam, signal, amount),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const judged = (candidates.data?.pages.flatMap((page) => page.items) ?? []).map(
    (candidate): Judged => ({
      key: keyOf(candidate),
      candidate,
      gap: dateGap(candidate.dayGap, t),
    }),
  );
  return { candidates, judged };
}

/** The candidates while they load, then their table and [Load more]. */
export function CandidateList({
  listed: { candidates, judged },
  ...table
}: Shown & {
  listed: ReturnType<typeof useJudgedCandidates>;
  chosenKey: string | undefined;
  onChoose: (key: string) => void;
  locked: boolean;
  none?: string;
}) {
  if (candidates.isPending) return <p role="status">{table.t("master.loading")}</p>;
  if (candidates.isError) return <LoadFailed t={table.t} retry={() => void candidates.refetch()} />;
  return (
    <>
      <CandidateTable candidates={judged} {...table} />
      <LoadMore pages={candidates} t={table.t} />
    </>
  );
}

/** The chosen candidate and its tick, and [Match]: locked while a match is in flight. */
function useMatchChoice(
  company: string,
  statementId: string,
  lineNo: number,
  judged: readonly Judged[],
  onMatched: () => void,
) {
  const [chosenKey, setChosenKey] = useState<string>();
  const [ticked, setTicked] = useState(false);
  const chosen = judged.find((entry) => entry.key === chosenKey);
  const matching = useMutation({
    mutationFn: ({ candidate, gap }: Judged) =>
      postMatch(company, {
        statementId,
        lineNo,
        entryId: candidate.entryId,
        journalLineNo: candidate.journalLineNo,
        ...(gap.crossPeriod ? { confirmCrossPeriod: true } : {}),
      }),
    onSuccess: onMatched,
  });
  /** While a match is in flight its choice and tick stay as sent, so nothing re-arms [Match]. */
  const locked = matching.isPending;
  /** The one gate [Match] and [Retry] share: a choice, ticked when cross-period, nothing in flight. */
  const sendable = chosen !== undefined && (!chosen.gap.crossPeriod || ticked) && !locked;
  const send = () => {
    if (chosen && sendable) matching.mutate(chosen);
  };
  const choose = (key: string) => {
    if (locked) return;
    setChosenKey(key);
    setTicked(false);
    matching.reset();
  };
  const tick = (next: boolean) => {
    if (locked) return;
    setTicked(next);
    matching.reset();
  };
  return { chosenKey, chosen, ticked, matching, locked, sendable, send, choose, tick };
}

export function MatchDialog({
  company,
  statementId,
  line,
  t,
  language,
  onClose,
  onMatched,
}: Shown & {
  company: string;
  statementId: string;
  line: DetailLine;
  onClose: () => void;
  onMatched: () => void;
}) {
  const dialog = useModalDialog(onClose);
  const listed = useJudgedCandidates(company, statementId, line.lineNo, t);
  const { chosenKey, chosen, ticked, matching, locked, sendable, send, choose, tick } =
    useMatchChoice(company, statementId, line.lineNo, listed.judged, onMatched);
  const amount = decimalText(line.amount, language);
  return (
    <dialog aria-modal="true" aria-labelledby="bank-match-title" {...dialog}>
      <h2 id="bank-match-title">
        {t("bankStatement.match.title", { line: line.lineNo, date: line.date, amount })}
      </h2>
      <CandidateList
        listed={listed}
        chosenKey={chosenKey}
        onChoose={choose}
        locked={locked}
        t={t}
        language={language}
      />
      {chosen?.gap.warning && (
        <CrossPeriod
          warning={chosen.gap.warning}
          ticked={ticked}
          onTick={tick}
          locked={locked}
          t={t}
        />
      )}
      <ActionError error={matching.error} retry={send} t={t} />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          {t("bankStatement.match.close")}
        </button>
        <button type="button" className="btn btn-primary" disabled={!sendable} onClick={send}>
          {t("bankStatement.match.confirm")}
        </button>
      </div>
    </dialog>
  );
}
