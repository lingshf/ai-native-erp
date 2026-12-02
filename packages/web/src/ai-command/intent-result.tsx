import type { ReactNode } from "react";
import type { AiIntentIssueDto, AiIntentResultDto } from "@erp/core/contracts/ai-intent";
import type { JournalDraftDto } from "@erp/core/contracts/journals";
import type { Language } from "../ui/index.ts";
import type { T } from "../ai-panel/ai-text.ts";
import type { AiCommandText } from "./ai-command-labels.ts";

type Candidate = Extract<AiIntentResultDto, { status: "candidate" }>;
type ResultProps = {
  result: AiIntentResultDto;
  t: T;
  text: AiCommandText;
  language: Language;
  badge: ReactNode;
  fill: (draft: JournalDraftDto) => void;
  rewrite: () => void;
};

/** One AI-02 result: a candidate card, the invalid issue list or the unsupported reason (D851). */
export function IntentResult({ result, t, text, badge, rewrite, ...rest }: ResultProps) {
  if (result.status === "candidate")
    return <CandidateCard candidate={result} t={t} text={text} badge={badge} {...rest} />;
  if (result.status === "unsupported")
    return (
      <section className="ai-result" aria-label={text.unsupported}>
        <p>
          {text.unsupported} {badge}
        </p>
        <p>{result.reason}</p>
      </section>
    );
  return (
    <section className="ai-result" aria-label={t("ai.invalidBadge")}>
      <header>
        <span className="badge danger">{t("ai.invalidBadge")}</span>
        {badge}
      </header>
      <p>{text.issues}</p>
      <ul>
        {result.issues.map((issue) => (
          <li key={`${issue.path.join(".")}:${issue.code}`}>{issueText(issue, text)}</li>
        ))}
      </ul>
      <button type="button" className="btn btn-secondary btn-sm" onClick={rewrite}>
        {text.rewrite}
      </button>
    </section>
  );
}

export function issueText({ path, code }: AiIntentIssueDto, text: AiCommandText) {
  if (code === "required" && path.length === 1 && path[0] === "party") return text.missingParty;
  if (code === "required" && path[0] === "lines" && path[2] === "product")
    return text.missingProduct;
  const word = code in text ? text[code as keyof AiCommandText] : code;
  return path.length ? `${path.join(".")}: ${word}` : word;
}

function CandidateCard({
  candidate,
  t,
  text,
  language,
  badge,
  fill,
}: Omit<ResultProps, "result" | "rewrite"> & { candidate: Candidate }) {
  const title = candidate.kind === "journal" ? text.journal : text[candidate.target.side];
  return (
    <section className="ai-result" aria-label={title}>
      <header>
        <strong>{title}</strong>
        <span className="badge">{t("ai.candidateBadge")}</span>
        {badge}
      </header>
      {candidate.kind === "journal" ? (
        <JournalLines draft={candidate.command} text={text} />
      ) : (
        <InvoiceLines candidate={candidate} text={text} language={language} />
      )}
      <p>{text.previewOk}</p>
      {candidate.explanation && (
        <p>
          <strong>{t("ai.rationale")}</strong> {candidate.explanation}
        </p>
      )}
      {candidate.kind === "journal" ? (
        <button type="button" className="btn btn-primary" onClick={() => fill(candidate.command)}>
          {text.fill}
        </button>
      ) : (
        <p className="jv-hint">{text.invoiceLater}</p>
      )}
    </section>
  );
}

function JournalLines({ draft, text }: { draft: JournalDraftDto; text: AiCommandText }) {
  return (
    <>
      <p>
        {text.memo}: {draft.memo}
      </p>
      <Rows
        head={[text.account, text.debit, text.credit]}
        rows={draft.lines.map((line) => [line.account, line.debit, line.credit])}
      />
    </>
  );
}

type InvoiceCandidate = Extract<Candidate, { kind: "invoice" }>;
function InvoiceLines(props: {
  candidate: InvoiceCandidate;
  text: AiCommandText;
  language: Language;
}) {
  const { candidate, text, language } = props;
  const { command } = candidate,
    { calculation } = candidate.preview;
  const money = (minor: number) =>
    (minor / 10 ** calculation.scale).toLocaleString(language === "zh" ? "zh-CN" : "en-US", {
      minimumFractionDigits: calculation.scale,
      maximumFractionDigits: calculation.scale,
    });
  return (
    <>
      <p>
        {text.party}: {command.party} · {calculation.currency}
      </p>
      <Rows
        head={[text.product, text.quantity, text.unitPrice]}
        rows={command.lines.map((line) => [line.product, line.quantity, line.unitPrice])}
      />
      <p>
        {text.net} {money(calculation.net)} · {text.tax} {money(calculation.tax)} · {text.gross}{" "}
        {money(calculation.gross)}
      </p>
    </>
  );
}

function Rows({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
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
          {rows.map((row, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: read-only candidate rows never reorder.
            <tr key={index}>
              {row.map((cell, column) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed columns.
                <td key={column}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
