import type { AiIntentResultDto } from "@erp/core/contracts/ai-intent";
import type { Language } from "../ui/index.ts";
import type { AiCommandText } from "./ai-command-labels.ts";
import { localeNumber, Rows } from "./candidate-rows.tsx";

type CountCandidate = Extract<AiIntentResultDto, { status: "candidate"; kind: "count" }>;
type PreviewLine = CountCandidate["preview"]["lines"][number];

/**
 * AI-11 (D881): the count candidate's lines with book, counted and difference from the read-only
 * preview. Shortage and surplus carry their words beside the semantic colour and a difference
 * always shows its sign; a surplus line needs its cost entered on the counts page, which the AI
 * never supplies.
 */
export function CountLines(props: {
  candidate: CountCandidate;
  text: AiCommandText;
  language: Language;
}) {
  const { candidate, text, language } = props;
  const { preview } = candidate;
  const quantity = (micros: number) => localeNumber(micros / 1e6, language, [0, 6]);
  const difference = ({ differenceMicros: micros }: PreviewLine) =>
    micros === 0 ? (
      "0"
    ) : (
      <>
        {micros > 0 && "+"}
        {quantity(micros)}{" "}
        <span className={`badge ${micros > 0 ? "success" : "danger"}`}>
          {micros > 0 ? text.surplus : text.shortage}
        </span>
      </>
    );
  return (
    <>
      <p>
        {text.countDate}: {candidate.draft.countDate} · {text.shortage} {preview.shortageLines} ·{" "}
        {text.surplus} {preview.surplusLines}
      </p>
      <Rows
        head={[text.product, text.book, text.counted, text.difference]}
        rows={preview.lines.map((line) => [
          line.product,
          quantity(line.bookQuantityMicros),
          quantity(line.countedQuantityMicros),
          difference(line),
        ])}
      />
      {preview.surplusLines > 0 && <p role="note">{text.surplusHint}</p>}
    </>
  );
}
