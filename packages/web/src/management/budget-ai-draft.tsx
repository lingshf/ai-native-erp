import { useEffect, useRef, useState } from "react";
import { aiStatusSchema, type AiStatusDto } from "@erp/core/contracts/ai-assistant";
import {
  type AiBudgetDraftResultDto,
  aiBudgetDraftResultSchema,
} from "@erp/core/contracts/management-accounting";
import { aiGuideUrl, aiStatusLabels } from "../ai-panel/ai-status-labels.ts";
import { AiErrorBar, AiStatusBar } from "../ai-panel/ai-status-bars.tsx";
import type { T } from "../ai-panel/ai-text.ts";
import { masterRequest } from "../master-data-client.ts";
import { label, type Language } from "../ui/index.ts";
import { budgetDraftLabels, type BudgetDraftText } from "./budget-ai-labels.ts";
import type { BudgetGroup } from "./budget-model.ts";

export type BudgetCandidate = Extract<AiBudgetDraftResultDto, { status: "candidate" }>;
type Props = {
  company: string;
  month: string;
  reportGroups: readonly BudgetGroup[] | undefined;
  language: Language;
  fill: (candidate: BudgetCandidate) => void;
  close: () => void;
};

/**
 * FAMA-08 (D861): "✦ AI draft budget", a lazy chunk of its own. A candidate only fills the budget
 * column; the page saves it when the user does. The disclosure names exactly what is sent (§2.1).
 */
export default function BudgetAiDraft({
  company,
  month,
  reportGroups,
  language,
  fill,
  close,
}: Props) {
  const text = budgetDraftLabels[language];
  const status = aiStatusLabels[language];
  const t: T = (key) => label(language, key);
  const state = useBudgetDraft({ company, month, reportGroups }, fill);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => panel.current?.focus(), []);
  return (
    <section
      ref={panel}
      tabIndex={-1}
      className="budget-ai card"
      aria-labelledby="budget-ai-title"
      onKeyDown={(event) => {
        if (event.key === "Escape") close();
      }}
    >
      <header>
        <h2 id="budget-ai-title">✦ {text.title}</h2>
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
          <summary>{text.summary}</summary>
          <p>{state.demo ? `${text.detail} ${text.demoScope}` : text.detail}</p>
        </details>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void state.send();
        }}
      >
        <label className="budget-ai-prompt">
          {text.prompt}
          <textarea
            rows={2}
            maxLength={500}
            value={state.prompt}
            placeholder={text.example}
            disabled={state.off}
            onChange={(event) => state.setPrompt(event.target.value)}
          />
        </label>
        <div className="budget-actions">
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
      {state.pending && <AiStatusBar>{t("ai.pending")}</AiStatusBar>}
      {state.error !== undefined && <AiErrorBar t={t} error={state.error} />}
      {state.result && <DraftOutcome result={state.result} text={text} />}
    </section>
  );
}

function DraftOutcome({ result, text }: { result: AiBudgetDraftResultDto; text: BudgetDraftText }) {
  if (result.status === "candidate")
    return (
      <div className="ai-result" role="status">
        <p>{text.filled}</p>
        {result.explanation && <p>{result.explanation}</p>}
      </div>
    );
  return (
    <div className="ai-result" role="alert">
      {result.status === "unsupported" ? (
        <p>{result.reason}</p>
      ) : (
        <>
          <p>{text.invalid}</p>
          <ul>
            {result.issues.map((issue) => (
              <li key={`${issue.path.join(".")}:${issue.code}`}>
                {text.issues[issue.code] ?? issue.code}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

type Target = Pick<Props, "company" | "month" | "reportGroups">;

/** Status once per opening; one request at a time; a cancelled or unmounted request is dropped. */
function useBudgetDraft(target: Target, fill: Props["fill"]) {
  const [status, setStatus] = useState<AiStatusDto | "failed">();
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState<AiBudgetDraftResultDto | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>();
  const active = useRef<AbortController | null>(null);
  useEffect(() => {
    masterRequest("/api/v1/ai/status", aiStatusSchema).then(setStatus, () => setStatus("failed"));
    return () => active.current?.abort();
  }, []);
  const ready = typeof status === "object" && status.modes.includes("budget-draft");
  async function send() {
    if (active.current || !ready || !prompt.trim()) return;
    const controller = new AbortController();
    active.current = controller;
    setPending(true);
    setError(undefined);
    setResult(null);
    try {
      const { reportGroups, ...month } = target;
      const body = { ...month, prompt: prompt.trim(), ...(reportGroups ? { reportGroups } : {}) };
      const value = await masterRequest("/api/v1/ai/budget-draft", aiBudgetDraftResultSchema, {
        method: "POST",
        body,
        signal: controller.signal,
      });
      if (active.current !== controller) return;
      setResult(value);
      if (value.status === "candidate") fill(value);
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
    sendable: ready && !pending && prompt.trim().length > 0,
    prompt,
    setPrompt,
    result,
    pending,
    error,
    send,
    cancel,
  };
}
