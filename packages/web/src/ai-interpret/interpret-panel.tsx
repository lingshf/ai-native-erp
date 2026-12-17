import { type FocusEvent, type RefObject, useEffect, useLayoutEffect, useRef } from "react";
import type { AiInterpretResultDto } from "@erp/core/contracts/ai-interpret";
import { label, type Language } from "../ui/index.ts";
import { aiGuideUrl, aiStatusLabels } from "../ai-panel/ai-status-labels.ts";
import { AiErrorBar, AiStatusBar } from "../ai-panel/ai-status-bars.tsx";
import { MasterDataFailure } from "../master-data-client.ts";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { T } from "../ai-panel/ai-text.ts";
import { interpretLabels, type InterpretText } from "./interpret-labels.ts";
import {
  type InterpretState,
  type InterpretTarget,
  type OnPanel,
  useInterpret,
} from "./use-interpret.ts";
import { useAbortKey } from "./use-abort-key.ts";
import "./ai-interpret.css";

type Props = {
  target: InterpretTarget;
  teaching: boolean;
  language: Language;
  close: () => void;
  onPanel?: OnPanel;
  abortKey?: number;
};

/**
 * AI-04 (D836, D852): the shared lazy "✦ AI interpretation" side panel. Every scope uses it; the
 * page names the target and the panel adds the question, teaching flag and language. Esc or
 * "Collapse" closes it and the page returns focus to its button.
 */
export default function InterpretPanel(props: Props) {
  const { target, teaching, language, close, onPanel } = props;
  const t: T = (key) => label(language, key);
  const text = interpretLabels[language],
    status = aiStatusLabels[language];
  const state = useInterpret(target, { teaching, language }, onPanel);
  const focus = useSendFocus(state);
  const scope = text.scopes[target.scope.kind];
  // The Cancel button's action, also taken when `abortKey` changes (D1124).
  const cancel = () => {
    focus.claim();
    state.cancel();
  };
  useAbortKey(props.abortKey, cancel);
  useEffect(() => {
    focus.panel.current?.focus();
  }, [focus.panel]);
  return (
    <aside
      ref={focus.panel}
      tabIndex={-1}
      className="ai-interpret"
      aria-labelledby="ai-interpret-title"
      aria-busy={state.pending || undefined}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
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
      <div className="ai-interpret-body">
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
        <QuestionForm
          state={state}
          text={text}
          sendLabel={state.demo ? text.demoSend : text.send}
          focus={focus}
          cancel={cancel}
        />
        {state.pending && <AiStatusBar>{t("ai.pending")}</AiStatusBar>}
        {state.error !== undefined &&
          (staleTradePreview(target, state.error) && "stale" in scope ? (
            <MessageBar tone="danger" role="alert">
              {scope.stale}
            </MessageBar>
          ) : invalidPageInputs(target, state.error) ? (
            <MessageBar tone="danger" role="alert">
              {text.invalidInputs}
            </MessageBar>
          ) : (
            <AiErrorBar t={t} error={state.error} />
          ))}
        {state.result ? (
          <InterpretResult
            result={state.result}
            text={text}
            badge={state.demo && status.demo}
            answerRef={focus.answer}
          />
        ) : (
          !state.pending && state.error === undefined && !state.off && <p>{text.empty}</p>
        )}
      </div>
    </aside>
  );
}

/** AI-23/24 (D1072 ③, D1079 ③): a trade preview that changed after it was shown; others keep AiErrorBar. */
function staleTradePreview(target: InterpretTarget, error: unknown): boolean {
  return (
    (target.scope.kind === "tradeSettlement" || target.scope.kind === "tradeAction") &&
    error instanceof MasterDataFailure &&
    error.status === 409 &&
    (error.detail?.fieldErrors ?? []).some(
      (field) =>
        field.path === "fingerprint" && field.messageKey === "api.error.tradeDocument.stale",
    )
  );
}

/**
 * F1 (D1273 ②): the server refused page inputs the page itself let through, so no AI was asked.
 * Only scopes that carry `inputs` can be refused that way; the trade scopes keep AiErrorBar.
 */
function invalidPageInputs(target: InterpretTarget, error: unknown): boolean {
  return (
    "inputs" in target.scope &&
    error instanceof MasterDataFailure &&
    error.status === 400 &&
    error.detail?.code === "INVALID_REQUEST"
  );
}

type SendFocus = ReturnType<typeof useSendFocus>;

/**
 * FOCUS-03 (D907): when a request starts, ends or is cancelled, focus moves once to the control
 * the new state offers — unless the user had moved focus out of the panel meanwhile. Whether the
 * panel owns focus is recorded before the state changes: afterwards a disabled send button or an
 * unmounted cancel button has already dropped focus to `body`.
 */
function useSendFocus(state: InterpretState) {
  const panel = useRef<HTMLElement>(null);
  const send = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const question = useRef<HTMLTextAreaElement>(null);
  const answer = useRef<HTMLElement>(null);
  const ownsFocus = useRef(false);
  const wasPending = useRef(state.pending);
  // Runs after every commit but moves focus only when `pending` flips.
  useLayoutEffect(() => {
    if (wasPending.current === state.pending) return;
    wasPending.current = state.pending;
    if (!ownsFocus.current) return;
    if (state.pending) cancel.current?.focus();
    else if (state.result?.status === "answer") answer.current?.focus();
    else if (state.result || state.error !== undefined) question.current?.focus();
    else send.current?.focus();
  });
  return {
    panel,
    send,
    cancel,
    question,
    answer,
    claim() {
      ownsFocus.current = panel.current?.contains(document.activeElement) ?? false;
    },
    onFocus() {
      ownsFocus.current = true;
    },
    onBlur(event: FocusEvent) {
      const next = event.relatedTarget;
      if (next instanceof Node && !panel.current?.contains(next)) ownsFocus.current = false;
    },
  };
}

function QuestionForm({
  state,
  text,
  sendLabel,
  focus,
  cancel,
}: {
  state: InterpretState;
  text: InterpretText;
  sendLabel: string;
  focus: SendFocus;
  cancel: () => void;
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        focus.claim();
        void state.send();
      }}
    >
      <label className="ai-interpret-question">
        {text.question}
        <textarea
          ref={focus.question}
          rows={2}
          maxLength={500}
          value={state.question}
          disabled={state.off}
          onChange={(event) => state.setQuestion(event.target.value)}
        />
      </label>
      <div className="ai-interpret-actions">
        <button
          ref={focus.send}
          type="submit"
          className="btn btn-primary"
          disabled={!state.sendable}
        >
          ✦ {sendLabel}
        </button>
        {state.pending && (
          <button ref={focus.cancel} type="button" className="btn btn-secondary" onClick={cancel}>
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
  answerRef,
}: {
  result: AiInterpretResultDto;
  text: InterpretText;
  badge: string | false;
  answerRef: RefObject<HTMLElement | null>;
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
    <article
      ref={answerRef}
      tabIndex={-1}
      className="ai-result"
      aria-labelledby="ai-interpret-answer-title"
    >
      <header>
        <h3 id="ai-interpret-answer-title">{text.answer}</h3>
        {badge && <span className="badge">{badge}</span>}
      </header>
      <div className="ai-interpret-answer">{result.text}</div>
      <p className="ai-interpret-boundary">{text.boundary}</p>
    </article>
  );
}
