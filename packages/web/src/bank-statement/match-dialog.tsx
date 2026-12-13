import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useModalDialog } from "../inventory/use-modal-dialog.ts";
import { decimalText } from "../management/page-text.ts";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Language } from "../ui/labels.ts";
import {
  type Candidate,
  type DetailLine,
  bankKeys,
  fetchCandidates,
  postMatch,
} from "./bank-api.ts";
import type { BankText } from "./bank-labels.ts";
import { ActionError, LoadFailed } from "./bank-shared.tsx";
import { type GapJudgment, dateGap } from "./match-judgment.ts";

// FG26-B §5, §11: [Choose entry] — a line's candidates nearest date first; one beyond the
// auto-match window needs [Confirm cross-period match] ticked before [Match] is enabled.

type Shown = { t: BankText; language: Language };
const columns = ["choose", "entryDate", "amount", "sourceRef", "memo", "dayGap"] as const;
const keyOf = (candidate: Candidate) => `${candidate.entryId}:${candidate.journalLineNo}`;

/** A candidate with its day-gap judgment, made once per render (rule 33). */
type Judged = { key: string; candidate: Candidate; gap: GapJudgment };

function CandidateRow({
  judged: { candidate, gap },
  chosen,
  onChoose,
  language,
}: {
  judged: Judged;
  chosen: boolean;
  onChoose: () => void;
  language: Language;
}) {
  return (
    <tr>
      <td>
        <input
          type="radio"
          name="bank-candidate"
          checked={chosen}
          aria-label={`${candidate.sourceRef} ${candidate.date}`}
          onChange={onChoose}
        />
      </td>
      <td>{candidate.date}</td>
      <td className="num">{decimalText(candidate.amount, language)}</td>
      <td>{candidate.sourceRef}</td>
      <td>{candidate.memo}</td>
      <td>{gap.text}</td>
    </tr>
  );
}

function CandidateTable({
  candidates,
  chosenKey,
  onChoose,
  t,
  language,
}: Shown & {
  candidates: readonly Judged[];
  chosenKey: string | undefined;
  onChoose: (key: string) => void;
}) {
  if (!candidates.length) return <p>{t("bankStatement.match.none")}</p>;
  return (
    <div className="grid-wrap">
      <table className="grid">
        <caption>{t("bankStatement.match.candidates")}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col">
                {t(`bankStatement.column.${column}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {candidates.map((judged) => (
            <CandidateRow
              key={judged.key}
              judged={judged}
              chosen={judged.key === chosenKey}
              onChoose={() => onChoose(judged.key)}
              language={language}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The chosen candidate's cross-period warning and tick box, when its gap needs them. */
function CrossPeriod({
  warning,
  ticked,
  onTick,
  t,
}: {
  warning: string;
  ticked: boolean;
  onTick: (ticked: boolean) => void;
  t: BankText;
}) {
  return (
    <MessageBar tone="warning">
      <p>{warning}</p>
      <label>
        <input
          type="checkbox"
          checked={ticked}
          onChange={(event) => onTick(event.target.checked)}
        />
        {t("bankStatement.match.confirmCrossPeriod")}
      </label>
    </MessageBar>
  );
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
  const [chosenKey, setChosenKey] = useState<string>();
  const [ticked, setTicked] = useState(false);
  const candidates = useQuery({
    queryKey: bankKeys.candidates(company, statementId, line.lineNo),
    queryFn: ({ signal }) => fetchCandidates(company, statementId, line.lineNo, signal),
  });
  const judged = (candidates.data?.items ?? []).map(
    (candidate): Judged => ({
      key: keyOf(candidate),
      candidate,
      gap: dateGap(candidate.dayGap, t),
    }),
  );
  const chosen = judged.find((entry) => entry.key === chosenKey);
  const crossPeriod = chosen?.gap.crossPeriod === true;
  const matching = useMutation({
    mutationFn: ({ candidate, gap }: Judged) =>
      postMatch(company, {
        statementId,
        lineNo: line.lineNo,
        entryId: candidate.entryId,
        journalLineNo: candidate.journalLineNo,
        ...(gap.crossPeriod ? { confirmCrossPeriod: true } : {}),
      }),
    onSuccess: onMatched,
  });
  const choose = (key: string) => {
    setChosenKey(key);
    setTicked(false);
    matching.reset();
  };
  const amount = decimalText(line.amount, language);
  return (
    <dialog aria-modal="true" aria-labelledby="bank-match-title" {...dialog}>
      <h2 id="bank-match-title">
        {t("bankStatement.match.title", { line: line.lineNo, date: line.date, amount })}
      </h2>
      {candidates.isPending && <p role="status">{t("master.loading")}</p>}
      {candidates.isError && <LoadFailed t={t} retry={() => void candidates.refetch()} />}
      {candidates.isSuccess && (
        <CandidateTable
          candidates={judged}
          chosenKey={chosenKey}
          onChoose={choose}
          t={t}
          language={language}
        />
      )}
      {chosen?.gap.warning && (
        <CrossPeriod warning={chosen.gap.warning} ticked={ticked} onTick={setTicked} t={t} />
      )}
      <ActionError error={matching.error} retry={() => chosen && matching.mutate(chosen)} t={t} />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          {t("bankStatement.match.close")}
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!chosen || (crossPeriod && !ticked) || matching.isPending}
          onClick={() => chosen && matching.mutate(chosen)}
        >
          {t("bankStatement.match.confirm")}
        </button>
      </div>
    </dialog>
  );
}
