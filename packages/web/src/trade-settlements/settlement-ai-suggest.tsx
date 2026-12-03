import { useEffect, useRef, useState } from "react";
import { aiStatusSchema, type AiStatusDto } from "@erp/core/contracts/ai-assistant";
import {
  type AiSettlementSuggestResultDto,
  aiSettlementSuggestResultSchema,
} from "@erp/core/contracts/ai-settlement-suggest";
import { aiGuideUrl, aiStatusLabels } from "../ai-panel/ai-status-labels.ts";
import { AiErrorBar, AiStatusBar } from "../ai-panel/ai-status-bars.tsx";
import { masterRequest } from "../master-data-client.ts";
import { MessageBar } from "../ui/components/message-bar.tsx";
import { label, type Language } from "../ui/index.ts";
import { changeCommand, type SettlementContext } from "./settlement-commands.ts";
import { settlementAiLabels, type SettlementAiText } from "./settlement-ai-labels.ts";
import type { Money } from "./settlement-model.ts";
import "./settlement-ai.css";

type Candidate = Extract<AiSettlementSuggestResultDto, { status: "candidate" }>;
type Props = { entry: SettlementContext; money: Money; language: Language; close: () => void };

/**
 * AI-08 (D866): "✦ AI settlement suggestion", a lazy chunk of its own. Putting a candidate into
 * the selection is the manual tick, item for item, in the same draft; the preview's `paymentId`
 * stays behind (`previewOnly`). Nothing is previewed or saved for the user.
 */
export default function SettlementAiSuggest({ entry, money, language, close }: Props) {
  const text = settlementAiLabels[language];
  const status = aiStatusLabels[language];
  const state = useSuggestion(entry, language);
  const [confirming, setConfirming] = useState<Candidate | null>(null);
  const [applied, setApplied] = useState(false);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => panel.current?.focus(), []);
  function put(candidate: Candidate) {
    const items = candidate.items.map(({ itemId, revision, gross }) => ({
      itemId,
      revision,
      gross,
      takeDiscount: false,
    }));
    changeCommand(entry, { ...entry.command, items });
    setConfirming(null);
    setApplied(true);
  }
  return (
    <section
      ref={panel}
      tabIndex={-1}
      className="tset-ai card"
      aria-labelledby="tset-ai-title"
      onKeyDown={(event) => {
        if (event.key === "Escape") close();
      }}
    >
      <header>
        <h2 id="tset-ai-title">✦ {text.title}</h2>
        {state.demo && <span className="badge">{status.demo}</span>}
        <button type="button" className="btn btn-subtle btn-sm" onClick={close}>
          {text.collapse}
        </button>
      </header>
      {applied && <MessageBar tone="warning">{text.applied}</MessageBar>}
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
      <SuggestForm state={state} text={text} />
      {state.pending && <AiStatusBar>{label(language, "ai.pending")}</AiStatusBar>}
      {state.error !== undefined && (
        <AiErrorBar t={(key) => label(language, key)} error={state.error} />
      )}
      {state.result?.status === "invalid" && (
        <div className="ai-result" role="alert">
          <p>{text.invalid}</p>
          <ul>
            {state.result.issues.map((issue) => (
              <li key={`${issue.path.join(".")}:${issue.code}`}>
                {text.issues[issue.code] ?? issue.code}
              </li>
            ))}
          </ul>
        </div>
      )}
      {state.result?.status === "candidate" && (
        <CandidateCard
          candidate={state.result}
          text={text}
          money={money}
          disabled={entry.locked}
          apply={(candidate) =>
            entry.command.items.length ? setConfirming(candidate) : put(candidate)
          }
        />
      )}
      {confirming && (
        <div className="tset-ai-confirm" role="alertdialog" aria-labelledby="tset-ai-replace">
          <p id="tset-ai-replace">{text.replace}</p>
          <button type="button" className="btn btn-primary" onClick={() => put(confirming)}>
            {text.replaceYes}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => setConfirming(null)}>
            {text.replaceNo}
          </button>
        </div>
      )}
    </section>
  );
}

type Suggestion = ReturnType<typeof useSuggestion>;

function SuggestForm({ state, text }: { state: Suggestion; text: SettlementAiText }) {
  return (
    <form
      className="tset-ai-form"
      onSubmit={(event) => {
        event.preventDefault();
        void state.send();
      }}
    >
      <label>
        {text.amount}
        <input
          inputMode="decimal"
          required
          value={state.amount}
          disabled={state.off}
          onChange={(event) => state.setAmount(event.target.value)}
        />
      </label>
      <label>
        {text.date}
        <input
          type="date"
          required
          value={state.date}
          disabled={state.off}
          onChange={(event) => state.setDate(event.target.value)}
        />
      </label>
      <label>
        {text.note}
        <textarea
          rows={2}
          maxLength={500}
          value={state.prompt}
          disabled={state.off}
          onChange={(event) => state.setPrompt(event.target.value)}
        />
      </label>
      <div className="tset-ai-actions">
        <button type="submit" className="btn btn-primary" disabled={!state.sendable}>
          ✦ {text.send}
        </button>
        {state.pending && (
          <button type="button" className="btn btn-secondary" onClick={state.cancel}>
            {text.cancel}
          </button>
        )}
      </div>
    </form>
  );
}

type CardProps = {
  candidate: Candidate;
  text: SettlementAiText;
  money: Money;
  disabled: boolean;
  apply: (candidate: Candidate) => void;
};

function CandidateCard({ candidate, text, money: format, disabled, apply }: CardProps) {
  const total = candidate.items.reduce((sum, item) => sum + item.gross, 0);
  return (
    <div className="ai-result" role="status">
      <table className="grid">
        <thead>
          <tr>
            <th scope="col">{text.externalNo}</th>
            <th scope="col">{text.dueDate}</th>
            <th scope="col">{text.gross}</th>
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
              {text.total}
            </th>
            <td className="num">{format(total)}</td>
          </tr>
        </tfoot>
      </table>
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

/** Status once per opening; one request at a time; a cancelled or unmounted request is dropped. */
function useSuggestion({ company, command }: SettlementContext, language: Language) {
  const [status, setStatus] = useState<AiStatusDto | "failed">();
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(command.accountingDate);
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState<AiSettlementSuggestResultDto | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>();
  const active = useRef<AbortController | null>(null);
  useEffect(() => {
    masterRequest("/api/v1/ai/status", aiStatusSchema).then(setStatus, () => setStatus("failed"));
    return () => active.current?.abort();
  }, []);
  const ready = typeof status === "object" && status.modes.includes("match");
  const sendable = ready && !pending && amount.trim() !== "" && date !== "";
  async function send() {
    if (active.current || !sendable) return;
    const controller = new AbortController();
    active.current = controller;
    setPending(true);
    setError(undefined);
    setResult(null);
    try {
      const { side, party, currency } = command;
      const note = prompt.trim() ? { prompt: prompt.trim() } : {};
      const body = { company: company.code, side, party, currency, date, amount, language };
      const value = await masterRequest(
        "/api/v1/ai/settlement-suggest",
        aiSettlementSuggestResultSchema,
        {
          method: "POST",
          body: { ...body, amount: amount.trim(), ...note },
          signal: controller.signal,
        },
      );
      if (active.current === controller) setResult(value);
    } catch (failure) {
      if (active.current === controller) setError(failure);
    } finally {
      if (active.current === controller) {
        active.current = null;
        setPending(false);
      }
    }
  }
  function cancel() {
    active.current?.abort();
    active.current = null;
    setPending(false);
  }
  return {
    demo: typeof status === "object" && status.provider === "demo",
    off: status !== undefined && !ready,
    sendable,
    ...{ amount, setAmount, date, setDate, prompt, setPrompt },
    ...{ result, pending, error, send, cancel },
  };
}
