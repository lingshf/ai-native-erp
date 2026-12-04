import type { ReactNode } from "react";
import type { AiIntentIssueDto, AiIntentResultDto } from "@erp/core/contracts/ai-intent";
import type { JournalDraftDto } from "@erp/core/contracts/journals";
import type { Language } from "../ui/index.ts";
import type { T } from "../ai-panel/ai-text.ts";
import type { AiCommandText } from "./ai-command-labels.ts";
import { CountLines } from "./count-candidate.tsx";

export type Candidate = Extract<AiIntentResultDto, { status: "candidate" }>;
type ResultProps = {
  result: AiIntentResultDto;
  t: T;
  text: AiCommandText;
  language: Language;
  /** The company's amount decimals, for order and quote amounts. */
  scale: number;
  badge: ReactNode;
  fill: (candidate: Candidate) => void;
  rewrite: () => void;
};

/** One AI-02 / AI-07 / AI-11 result: a candidate card, the invalid issue list or the unsupported reason (D851). */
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
  scale,
  badge,
  fill,
}: Omit<ResultProps, "result" | "rewrite"> & { candidate: Candidate }) {
  const { title, button } = cardText(candidate, text);
  return (
    <section className="ai-result" aria-label={title}>
      <header>
        <strong>{title}</strong>
        <span className="badge">{t("ai.candidateBadge")}</span>
        {badge}
      </header>
      {candidate.kind === "journal" ? (
        <JournalLines draft={candidate.command} text={text} />
      ) : candidate.kind === "count" ? (
        <CountLines candidate={candidate} text={text} language={language} />
      ) : (
        <TradeLines {...tradeFacts(candidate, scale)} text={text} language={language} />
      )}
      <p>{text.previewOk}</p>
      {candidate.explanation && (
        <p>
          <strong>{t("ai.rationale")}</strong> {candidate.explanation}
        </p>
      )}
      <button type="button" className="btn btn-primary" onClick={() => fill(candidate)}>
        {button}
      </button>
    </section>
  );
}

function cardText(candidate: Candidate, text: AiCommandText) {
  if (candidate.kind === "journal") return { title: text.journal, button: text.fill };
  if (candidate.kind === "count") return { title: text.count, button: text.fillCount };
  if (candidate.kind === "invoice")
    return { title: text[candidate.target.side], button: text.fillInvoice };
  if (candidate.kind === "order")
    return { title: text[`order${candidate.target.side}`], button: text.fillOrder };
  return { title: text.quote, button: text.fillQuote };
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

type TradeFacts = {
  command: { party: string; lines: { product: string; quantity: string; unitPrice: string }[] };
  amounts: { currency: string; scale: number; net: number; tax: number; gross: number };
  validUntil?: string;
};
/** An invoice prices with its own scale; an order or quote (D865) with the company's. */
function tradeFacts(
  candidate: Exclude<Candidate, { kind: "journal" | "count" }>,
  scale: number,
): TradeFacts {
  if (candidate.kind === "invoice")
    return { command: candidate.command, amounts: candidate.preview.calculation };
  const amounts = { ...candidate.preview, currency: candidate.previewCommand.currency, scale };
  return candidate.kind === "quote"
    ? {
        command: candidate.previewCommand,
        amounts,
        validUntil: candidate.previewCommand.validUntil,
      }
    : { command: candidate.previewCommand, amounts };
}

function TradeLines(props: TradeFacts & { text: AiCommandText; language: Language }) {
  const { command, amounts, validUntil, text, language } = props;
  const money = (minor: number) =>
    (minor / 10 ** amounts.scale).toLocaleString(language === "zh" ? "zh-CN" : "en-US", {
      minimumFractionDigits: amounts.scale,
      maximumFractionDigits: amounts.scale,
    });
  return (
    <>
      <p>
        {text.party}: {command.party} · {amounts.currency}
        {validUntil && ` · ${text.validUntil} ${validUntil}`}
      </p>
      <Rows
        head={[text.product, text.quantity, text.unitPrice]}
        rows={command.lines.map((line) => [line.product, line.quantity, line.unitPrice])}
      />
      <p>
        {text.net} {money(amounts.net)} · {text.tax} {money(amounts.tax)} · {text.gross}{" "}
        {money(amounts.gross)}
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
