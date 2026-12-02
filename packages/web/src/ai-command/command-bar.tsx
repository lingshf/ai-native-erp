import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { aiIntentDemoExamples } from "@erp/core/contracts/ai-intent";
import { label, type Language } from "../ui/index.ts";
import { offerAiHandoff } from "../ai-handoff.ts";
import { mayLeaveGuarded } from "../leave-guard-history.ts";
import { useModalDialog } from "../inventory/use-modal-dialog.ts";
import { aiGuideUrl, aiStatusLabels } from "../ai-panel/ai-status-labels.ts";
import { AiErrorBar, AiStatusBar } from "../ai-panel/ai-status-bars.tsx";
import type { T } from "../ai-panel/ai-text.ts";
import { aiCommandLabels } from "./ai-command-labels.ts";
import { type Candidate, IntentResult } from "./intent-result.tsx";
import { type IntentState, useIntent } from "./use-intent.ts";
import "./ai-command.css";

/**
 * AI-02 (D851): the lazy Ctrl+K command bar. Off (or no `intent` mode) shows only the setup guide
 * with the input disabled; demo shows the badge, the demo wording and "Run demo". A journal candidate
 * is handed to the journals page, an invoice candidate (AI-03, D853) to the trade invoices page, each
 * as a new unsaved entry.
 */
export default function CommandBar({ language, close }: { language: Language; close: () => void }) {
  const dialog = useModalDialog(close);
  const t: T = (key) => label(language, key);
  const text = aiCommandLabels[language],
    status = aiStatusLabels[language];
  const intent = useIntent();
  const navigate = useNavigate();
  const here = useLocation();
  const input = useRef<HTMLInputElement>(null);
  const demo = intent.provider === "demo";
  const badge = demo && <span className="badge">{status.demo}</span>;
  useEffect(() => {
    if (intent.ready) input.current?.focus();
  }, [intent.ready]);
  function fill(candidate: Candidate) {
    const company = intent.resultCompany;
    if (!company) return;
    const path = candidate.kind === "journal" ? "/journals" : "/trade-invoices";
    const shown = new URLSearchParams(here.search).get("company") ?? intent.companies[0]?.code;
    // The open editor of the same page and company takes it in place, asking there before replacing
    // (once) and keeping the address and history; any other target leaves this page, so its guard
    // asks first, and a cancel or busy page stays put (D853).
    const samePage = here.pathname === path && shown === company;
    if (!samePage && !mayLeaveGuarded()) return close();
    if (candidate.kind === "journal")
      offerAiHandoff({ company, page: "journals", draft: candidate.command });
    else offerAiHandoff({ company, page: "tradeInvoices", command: candidate.command });
    if (!samePage) navigate(`${path}?company=${encodeURIComponent(company)}`);
    close();
  }
  function rewrite() {
    input.current?.focus();
    input.current?.select();
  }
  return (
    <dialog aria-modal="true" aria-labelledby="ai-command-title" className="ai-command" {...dialog}>
      <header>
        <h2 id="ai-command-title">{text.title}</h2>
        {badge}
        <button type="button" className="btn btn-subtle btn-sm" onClick={close}>
          {text.close}
        </button>
      </header>
      {intent.off ? (
        <AiStatusBar>
          <a href={aiGuideUrl}>{status.off}</a>
        </AiStatusBar>
      ) : (
        <details>
          <summary>{demo ? text.demoScope : text.scope}</summary>
          <p>
            <strong>{t("ai.boundary")}</strong> {text.scopeDetail}
          </p>
        </details>
      )}
      <IntentForm
        intent={intent}
        language={language}
        t={t}
        input={input}
        sendLabel={demo ? status.send : text.send}
      />
      {intent.pending && <AiStatusBar>{t("ai.pending")}</AiStatusBar>}
      {intent.error !== undefined && <AiErrorBar t={t} error={intent.error} />}
      {intent.result && (
        <IntentResult
          result={intent.result}
          t={t}
          text={text}
          language={language}
          badge={badge}
          fill={fill}
          rewrite={rewrite}
        />
      )}
    </dialog>
  );
}

type FormProps = {
  intent: IntentState;
  language: Language;
  t: T;
  input: React.RefObject<HTMLInputElement | null>;
  sendLabel: string;
};

function IntentForm({ intent, language, t, input, sendLabel }: FormProps) {
  const text = aiCommandLabels[language];
  const locked = !intent.ready || intent.pending;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void intent.send();
      }}
    >
      <div className="ai-command-context">
        <label>
          {text.company}
          <select
            disabled={locked}
            value={intent.company}
            onChange={(event) => intent.setCompany(event.target.value)}
          >
            {intent.companies.map((item) => (
              <option key={item.code} value={item.code}>
                {item.code} · {item.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {text.month}
          <input
            type="month"
            disabled={locked}
            value={intent.month}
            onChange={(event) => intent.setMonth(event.target.value)}
          />
        </label>
      </div>
      <label className="ai-command-prompt">
        {text.prompt}
        <input
          ref={input}
          maxLength={4000}
          disabled={locked}
          value={intent.prompt}
          onChange={(event) => intent.setPrompt(event.target.value)}
        />
      </label>
      {!intent.off && (
        <p className="ai-command-examples">
          {text.examples}:
          {aiIntentDemoExamples[language].map((example) => (
            <button
              key={example}
              type="button"
              className="btn btn-subtle btn-sm"
              disabled={locked}
              onClick={() => intent.setPrompt(example)}
            >
              {example}
            </button>
          ))}
        </p>
      )}
      <div className="ai-command-actions">
        <button type="submit" className="btn btn-primary" disabled={!intent.sendable}>
          ✦ {sendLabel}
        </button>
        {intent.pending && (
          <button type="button" className="btn btn-secondary" onClick={intent.cancel}>
            {t("ai.cancel")}
          </button>
        )}
      </div>
    </form>
  );
}
