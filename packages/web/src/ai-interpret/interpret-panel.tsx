import { useEffect, useRef } from "react";
import type { AiInterpretResultDto } from "@erp/core/contracts/ai-interpret";
import { label, type Language } from "../ui/index.ts";
import { aiGuideUrl, aiStatusLabels } from "../ai-panel/ai-status-labels.ts";
import { AiErrorBar, AiStatusBar } from "../ai-panel/ai-status-bars.tsx";
import type { T } from "../ai-panel/ai-text.ts";
import { interpretLabels, type InterpretText } from "./interpret-labels.ts";
import { type InterpretState, type InterpretTarget, useInterpret } from "./use-interpret.ts";
import "./ai-interpret.css";

type Props = {
  target: InterpretTarget;
  teaching: boolean;
  language: Language;
  close: () => void;
};

/**
 * AI-04 (D836, D852): the shared lazy "✦ AI interpretation" side panel. Every scope uses it; the
 * page names the target and the panel adds the question, teaching flag and language. Esc or
 * "Collapse" closes it and the page returns focus to its button.
 */
export default function InterpretPanel({ target, teaching, language, close }: Props) {
  const t: T = (key) => label(language, key);
  const text = interpretLabels[language],
    status = aiStatusLabels[language];
  const state = useInterpret(target, { teaching, language });
  const panel = useRef<HTMLElement>(null);
  const scope = text.scopes[target.scope.kind];
  useEffect(() => {
    panel.current?.focus();
  }, []);
  return (
    <aside
      ref={panel}
      tabIndex={-1}
      className="ai-interpret"
      aria-labelledby="ai-interpret-title"
      onKeyDown={(event) => {
        if (event.key === "Escape") close();
      }}
    >
      <header>
        <h2 id="ai-interpret-title">{text.title}</h2>
        {state.demo && <span className="badge">{status.demo}</span>}
        <button type="button" className="btn btn-subtle btn-sm" onClick={close}>
          {text.collapse}
        </button>
      </header>
      {state.off ? (
        <AiStatusBar>
          <a href={aiGuideUrl}>{status.off}</a>
        </AiStatusBar>
      ) : (
        <details>
          <summary>{scope.summary}</summary>
          <p>{state.demo ? `${scope.detail} ${text.demoScope}` : scope.detail}</p>
        </details>
      )}
      <QuestionForm state={state} text={text} sendLabel={state.demo ? text.demoSend : text.send} />
      {state.pending && <AiStatusBar>{t("ai.pending")}</AiStatusBar>}
      {state.error !== undefined && <AiErrorBar t={t} error={state.error} />}
      {state.result ? (
        <InterpretResult result={state.result} text={text} badge={state.demo && status.demo} />
      ) : (
        !state.pending && state.error === undefined && !state.off && <p>{text.empty}</p>
      )}
    </aside>
  );
}

function QuestionForm({
  state,
  text,
  sendLabel,
}: {
  state: InterpretState;
  text: InterpretText;
  sendLabel: string;
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void state.send();
      }}
    >
      <label className="ai-interpret-question">
        {text.question}
        <textarea
          rows={2}
          maxLength={500}
          value={state.question}
          disabled={state.off}
          onChange={(event) => state.setQuestion(event.target.value)}
        />
      </label>
      <div className="ai-interpret-actions">
        <button type="submit" className="btn btn-primary" disabled={!state.sendable}>
          ✦ {sendLabel}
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

function InterpretResult({
  result,
  text,
  badge,
}: {
  result: AiInterpretResultDto;
  text: InterpretText;
  badge: string | false;
}) {
  if (result.status === "invalid")
    return (
      <div className="ai-result" role="alert">
        <p>{text.invalid}</p>
        <ul>
          {result.issues.map((issue) => (
            <li key={`${issue.path.join(".")}:${issue.code}`}>
              {text.issues[issue.code] ?? issue.code}
            </li>
          ))}
        </ul>
      </div>
    );
  return (
    <article className="ai-result">
      <header>
        <h3>{text.answer}</h3>
        {badge && <span className="badge">{badge}</span>}
      </header>
      <div className="ai-interpret-answer">{result.text}</div>
      <p className="ai-interpret-boundary">{text.boundary}</p>
    </article>
  );
}
