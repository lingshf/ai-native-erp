import { useEffect, useRef, useState } from "react";
import type { AiSettlementSuggestViewDto } from "@erp/core/contracts/ai-settlement-suggest-view";
import { aiGuideUrl, aiStatusLabels } from "../ai-panel/ai-status-labels.ts";
import { AiErrorBar, AiStatusBar } from "../ai-panel/ai-status-bars.tsx";
import { label, type Language } from "../ui/index.ts";
import type { SettlementContext } from "./settlement-commands.ts";
import { settlementAiLabels, type SettlementAiText } from "./settlement-ai-labels.ts";
import type { Money } from "./settlement-model.ts";
import { useSuggestion } from "./use-settlement-suggestion.ts";

type Candidate = Extract<AiSettlementSuggestViewDto, { status: "candidate" }>;
type T = (key: Exclude<Parameters<typeof label>[1], "shell.httpError">) => string;
type Props = {
  entry: SettlementContext;
  money: Money;
  language: Language;
  close: () => void;
  /** The route keeps its page-top notice while the draft holds exactly these items. */
  applied: (items: SettlementContext["command"]["items"]) => void;
};

/**
 * AI-08 (D866): "✦ AI settlement suggestion", a lazy chunk of its own. Putting a candidate into
 * the selection is the manual tick, item for item, in the same draft; the preview's `paymentId`
 * stays behind (`previewOnly`). Nothing is previewed or saved for the user. Only the answer for the
 * draft's current scope can be put in, and never while a preview or save holds the draft lock.
 */
export default function SettlementAiSuggest(props: Props) {
  const { entry, money, language, close: hide, applied } = props;
  const text = settlementAiLabels[language];
  const status = aiStatusLabels[language];
  const t: T = (key) => label(language, key);
  const state = useSuggestion(entry, language);
  const [confirming, setConfirming] = useState<Candidate | null>(null);
  const panel = useRef<HTMLElement>(null);
  // The route renders this panel right after its "✦" button; closing hands focus back to it.
  const opener = useRef<Element | null>(null);
  useEffect(() => {
    opener.current = panel.current?.previousElementSibling ?? null;
    panel.current?.focus();
  }, []);
  function close() {
    hide();
    (opener.current as HTMLElement | null)?.focus();
  }
  function put(candidate: Candidate) {
    setConfirming(null);
    if (entry.locked || entry.running.current) return;
    const items = candidate.items.map(({ itemId, revision, gross }) => {
      return { itemId, revision, gross, takeDiscount: false };
    });
    // changeCommand by hand: importing it would tie this chunk to the route's whole closure.
    entry.sequence.current++;
    entry.setSaved({ command: { ...entry.command, items }, pending: null });
    entry.setPreview(null);
    entry.setReceipt(null);
    entry.setError(null);
    applied(items);
  }
  const result = state.result;
  return (
    <section
      ref={panel}
      tabIndex={-1}
      className="card"
      aria-labelledby="tset-ai-title"
      onKeyDown={(event) => event.key === "Escape" && close()}
    >
      <header>
        <h3 id="tset-ai-title">✦ {text.title}</h3>
        {state.demo && <span className="badge">{status.demo}</span>}
        <button type="button" className="btn btn-subtle btn-sm" onClick={close}>
          {t("ai.discard")}
        </button>
      </header>
      <div className="body">
        {state.off ? (
          <AiStatusBar>
            <a href={aiGuideUrl}>{status.off}</a>
          </AiStatusBar>
        ) : (
          <details>
            <summary>{text.summary}</summary>
            <p>{state.demo ? `${text.detail} ${text.demoScope}` : text.detail}</p>
          </details>
        )}
        <SuggestForm state={state} text={text} t={t} />
        {state.pending && <AiStatusBar>{t("ai.pending")}</AiStatusBar>}
        {state.error !== undefined && <AiErrorBar t={t} error={state.error} />}
        {result?.status === "invalid" && (
          <div role="alert">
            <p>{t("ai.invalid")}</p>
            <ul>
              {result.issues.map(({ path, code }) => (
                <li key={`${path.join(".")}:${code}`}>{text.issues[code] ?? t("ai.response")}</li>
              ))}
            </ul>
          </div>
        )}
        {result?.status === "candidate" && (
          <CandidateCard
            candidate={result}
            text={text}
            t={t}
            money={money}
            disabled={entry.locked}
            apply={(candidate) =>
              entry.command.items.length ? setConfirming(candidate) : put(candidate)
            }
          />
        )}
        {confirming && confirming === result && (
          <div className="ui-form-actions" role="alertdialog" aria-labelledby="tset-ai-replace">
            <p id="tset-ai-replace">{text.replace}</p>
            <button
              type="button"
              className="btn btn-primary"
              disabled={entry.locked}
              onClick={() => put(confirming)}
            >
              {t("journal.replace")}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setConfirming(null)}>
              {t("master.cancel")}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

type Suggestion = ReturnType<typeof useSuggestion>;
type TextProps = { text: SettlementAiText; t: T };

function SuggestForm({ state, text, t }: TextProps & { state: Suggestion }) {
  return (
    <form
      className="ui-form-grid"
      onSubmit={(event) => {
        event.preventDefault();
        void state.send();
      }}
    >
      <label className="ui-field">
        {text.amount}
        <input
          inputMode="decimal"
          required
          value={state.amount}
          disabled={state.off}
          onChange={(event) => state.setAmount(event.target.value)}
        />
      </label>
      <label className="ui-field">
        {text.date}
        <input
          type="date"
          required
          value={state.date}
          disabled={state.off}
          onChange={(event) => state.setDate(event.target.value)}
        />
      </label>
      <label className="ui-field">
        {text.note}
        <textarea
          rows={2}
          maxLength={500}
          value={state.prompt}
          disabled={state.off}
          onChange={(event) => state.setPrompt(event.target.value)}
        />
      </label>
      <div className="ui-form-actions">
        <button type="submit" className="btn btn-primary" disabled={!state.sendable}>
          ✦ {text.send}
        </button>
        {state.pending && (
          <button type="button" className="btn btn-secondary" onClick={state.cancel}>
            {t("ai.cancel")}
          </button>
        )}
      </div>
    </form>
  );
}

type CardProps = TextProps & {
  candidate: Candidate;
  money: Money;
  disabled: boolean;
  apply: (candidate: Candidate) => void;
};

function CandidateCard({ candidate, text, t, money: format, disabled, apply }: CardProps) {
  const total = candidate.items.reduce((sum, item) => sum + item.gross, 0);
  return (
    <div role="status">
      <div className="grid-wrap">
        <table className="grid">
          <thead>
            <tr>
              <th scope="col">{t("tset.item")}</th>
              <th scope="col">{t("tinv.dueDate")}</th>
              <th scope="col">{t("tset.amount")}</th>
            </tr>
          </thead>
          <tbody>
            {candidate.items.map((item) => (
              <tr key={item.itemId}>
                <td>{item.externalNo}</td>
                <td>{item.dueDate}</td>
                <td className="num">{format(item.gross)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={2}>
                {t("journal.total")}
              </th>
              <td className="num">{format(total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p>{candidate.explanation}</p>
      <button
        type="button"
        className="btn btn-primary"
        disabled={disabled}
        onClick={() => apply(candidate)}
      >
        {text.apply}
      </button>
    </div>
  );
}
