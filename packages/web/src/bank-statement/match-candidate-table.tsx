import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { Candidate } from "./bank-api.ts";
import type { BankText } from "./bank-labels.ts";
import type { GapJudgment } from "./match-judgment.ts";

// FG26-B §11: the [Choose entry] candidate table, one radio per candidate.

export type Shown = { t: BankText; language: Language };
const columns = ["choose", "entryDate", "amount", "sourceRef", "memo", "dayGap"] as const;

/** A candidate with its day-gap judgment, made once per render (rule 33). */
export type Judged = { key: string; candidate: Candidate; gap: GapJudgment };

function CandidateRow({
  judged: { candidate, gap },
  chosen,
  onChoose,
  locked,
  language,
}: {
  judged: Judged;
  chosen: boolean;
  onChoose: () => void;
  locked: boolean;
  language: Language;
}) {
  return (
    <tr>
      <td>
        <input
          type="radio"
          name="bank-candidate"
          checked={chosen}
          disabled={locked}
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

export function CandidateTable({
  candidates,
  chosenKey,
  onChoose,
  locked,
  none,
  t,
  language,
}: Shown & {
  candidates: readonly Judged[];
  chosenKey: string | undefined;
  onChoose: (key: string) => void;
  locked: boolean;
  /** What an empty list says; a match's by default, a correction's says one cent away. */
  none?: string;
}) {
  if (!candidates.length) return <p>{none ?? t("bankStatement.match.none")}</p>;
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
              locked={locked}
              language={language}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
