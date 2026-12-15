import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { aiIntentDemoExamples } from "@erp/core/contracts/ai-intent";
import { label, type Language } from "../ui/index.ts";
import { type AiHandoff, offerAiHandoff } from "../ai-handoff.ts";
import { mayLeaveGuarded } from "../leave-guard-history.ts";
import { useModalDialog } from "../inventory/use-modal-dialog.ts";
import { aiGuideUrl, aiStatusLabels } from "../ai-panel/ai-status-labels.ts";
import { AiErrorBar, AiStatusBar } from "../ai-panel/ai-status-bars.tsx";
import type { T } from "../ai-panel/ai-text.ts";
import { aiCommandLabels } from "./ai-command-labels.ts";
import { type Candidate, IntentResult } from "./intent-result.tsx";
import { type IntentState, useIntent } from "./use-intent.ts";
import { PageMatches } from "./page-matches.tsx";
import "./ai-command.css";

const candidatePaths = {
  journal: "/journals",
  invoice: "/trade-invoices",
  order: "/trade-orders",
  quote: "/trade-quotes",
  count: "/inventory",
  settlement: "/trade-settlements",
} as const;

/** The target address; a count opens the inventory page's counts view (AI-11, §16.12). */
const candidateQuery = (kind: Candidate["kind"], company: string) =>
  new URLSearchParams(kind === "count" ? { company, view: "counts" } : { company });

/** The page's hand-off; the preview-only number named by `previewOnly` stays behind (D865 ②). */
function candidateHandoff(candidate: Candidate, company: string): AiHandoff {
  if (candidate.kind === "journal") return { company, page: "journals", draft: candidate.command };
  if (candidate.kind === "count") return { company, page: "inventoryCounts", ...candidate.draft };
  if (candidate.kind === "invoice")
    return { company, page: "tradeInvoices", command: candidate.command };
  if (candidate.kind === "settlement")
    return { company, page: "tradeSettlements", command: candidate.command };
  if (candidate.kind === "order") {
    const { orderId: _, ...command } = candidate.previewCommand;
    return { company, page: "tradeOrders", command };
  }
  const { quoteId: _, ...command } = candidate.previewCommand;
  return { company, page: "tradeQuotes", command };
}

/**
 * AI-02 (D851): the lazy Ctrl+K command bar. Off (or no `intent` mode) shows the setup guide and
 * keeps only the prompt, which still finds pages (NAV-01e, D1218); demo shows the badge, the demo
 * wording and "Run demo". A journal candidate
 * is handed to the journals page, an invoice candidate (AI-03, D853) to the trade invoices page, each
 * as a new unsaved entry; AI-07 (D865) adds orders and quotes, handed over without their number,
 * and AI-13 (D906) settlements, without their payment id. NAV-01c (D1199 §5) may open it with a
 * prompt already typed.
 */
export default function CommandBar({
  language,
  close,
  prompt,
}: {
  language: Language;
  /** `focusTo`: where focus goes instead of back to the opener (the main area after a page opened). */
  close: (focusTo?: HTMLElement | null) => void;
  prompt?: string;
}) {
  const dialog = useModalDialog(close);
  const t: T = (key) => label(language, key);
  const text = aiCommandLabels[language],
    status = aiStatusLabels[language];
  const intent = useIntent(prompt);
  const navigate = useNavigate();
  const here = useLocation();
  const input = useRef<HTMLInputElement>(null);
  const demo = intent.provider === "demo";
  const badge = demo && <span className="badge">{status.demo}</span>;
  useEffect(() => {
    if (!intent.loading) input.current?.focus();
  }, [intent.loading]);
  function fill(candidate: Candidate) {
    const company = intent.resultCompany;
    // A candidate is filled only into the company it was asked for (FAMA-02c, D842).
    if (!company || company !== intent.company) return;
    const path = candidatePaths[candidate.kind];
    // The open editor of the same page and company takes it in place, asking there before replacing
    // (once) and keeping the address and history; any other target leaves this page, so its guard
    // asks first, and a cancel or busy page stays put (D853).
    const query = candidateQuery(candidate.kind, company);
    const view = new URLSearchParams(here.search).get("view");
    const samePage =
      here.pathname === path && intent.company === company && view === query.get("view");
    if (!samePage && !mayLeaveGuarded()) return close();
    offerAiHandoff(candidateHandoff(candidate, company));
    if (!samePage) navigate(`${path}?${query}`);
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
        <button type="button" className="btn btn-subtle btn-sm" onClick={() => close()}>
          {text.close}
        </button>
      </header>
      {intent.off ? (
        <AiStatusBar>
          {text.offJump} <a href={aiGuideUrl}>{status.off}</a>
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
        opened={() => close(document.getElementById("workspace-main"))}
      />
      {intent.pending && <AiStatusBar>{t("ai.pending")}</AiStatusBar>}
      {intent.error !== undefined && <AiErrorBar t={t} error={intent.error} />}
      {intent.foreign && <AiStatusBar>{text.foreign}</AiStatusBar>}
      {intent.result && (
        <IntentResult
          result={intent.result}
          t={t}
          text={text}
          language={language}
          scale={intent.scale}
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
  opened: () => void;
};

function IntentForm({ intent, language, t, input, sendLabel, opened }: FormProps) {
  const text = aiCommandLabels[language];
  const locked = !intent.ready || intent.pending;
  // With AI not set up the prompt still finds pages (NAV-01e, D1218 ②).
  const promptLocked = intent.loading || intent.pending;
  const pagesShown = !promptLocked && !intent.result && intent.prompt.trim() !== "";
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void intent.send();
      }}
    >
      <div className="ai-command-context">
        <p>
          {text.company}
          <strong>{intent.company || "—"}</strong>
        </p>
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
          disabled={promptLocked}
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
      {pagesShown && (
        <PageMatches
          language={language}
          query={intent.prompt}
          input={input}
          jump={intent.off}
          opened={opened}
        />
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
