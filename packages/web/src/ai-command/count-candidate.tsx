import type { AiIntentResultDto } from "@erp/core/contracts/ai-intent";
import type { Language } from "../ui/index.ts";
import type { AiCommandText } from "./ai-command-labels.ts";

type CountCandidate = Extract<AiIntentResultDto, { status: "candidate"; kind: "count" }>;
type PreviewLine = CountCandidate["preview"]["lines"][number];

/** A quantity in micros as text; a difference always shows its sign, never only its colour. */
function quantity(micros: number, language: Language, signed = false) {
  const text = (micros / 1_000_000).toLocaleString(language === "zh" ? "zh-CN" : "en-US", {
    maximumFractionDigits: 6,
  });
  return signed && micros > 0 ? `+${text}` : text;
}

function Difference({ line, text }: { line: PreviewLine; text: AiCommandText }) {
  if (line.differenceMicros === 0) return null;
  const surplus = line.differenceMicros > 0;
  return (
    <span className={`badge ${surplus ? "success" : "danger"}`}>
      {surplus ? text.surplus : text.shortage}
    </span>
  );
}

/**
 * AI-11 (D881): the count candidate's lines with book, counted and difference from the read-only
 * preview. Shortage and surplus carry their words beside the semantic colour; a surplus line
 * needs its cost entered on the counts page, which the AI never supplies.
 */
export function CountLines(props: {
  candidate: CountCandidate;
  text: AiCommandText;
  language: Language;
}) {
  const { candidate, text, language } = props;
  const { preview } = candidate;
  const head = [text.product, text.book, text.counted, text.difference];
  return (
    <>
      <p>
        {text.countDate}: {candidate.draft.countDate} · {text.shortage} {preview.shortageLines} ·{" "}
        {text.surplus} {preview.surplusLines}
      </p>
      <div className="grid-wrap">
        <table className="grid">
          <thead>
            <tr>
              {head.map((cell) => (
                <th key={cell} scope="col">
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {preview.lines.map((line) => (
              <tr key={line.product}>
                <th scope="row">{line.product}</th>
                <td className="num">{quantity(line.bookQuantityMicros, language)}</td>
                <td className="num">{quantity(line.countedQuantityMicros, language)}</td>
                <td className="num">
                  {quantity(line.differenceMicros, language, true)}{" "}
                  <Difference line={line} text={text} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {preview.surplusLines > 0 && <p role="note">{text.surplusHint}</p>}
    </>
  );
}
