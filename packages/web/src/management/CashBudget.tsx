import { useState } from "react";
import type { CashBudgetInput } from "@erp/core/contracts/cash-budget";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as JointProducts: the preload lists match, which keeps the first screen
// within its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CashBudgetInputsCard } from "./cash-budget-inputs.tsx";
import { type CashText, cashBudgetText } from "./cash-budget-labels.ts";
import { CashBudgetResult } from "./cash-budget-result.tsx";
import { CompanyPage } from "./company-page.tsx";
import { businessKey, type CashBudgetState, useCashBudget } from "./use-cash-budget.ts";
import "./cash-budget.css";

/**
 * FAMA-47 (D1136): MA-19's quarterly cash budget with short-term borrowing at a minimum cash
 * balance. A teaching calculator: calculated in the browser as the inputs are typed; nothing is
 * read from or written to the books.
 */
export default function CashBudget({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = cashBudgetText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page cash">
          <PageHeader
            title={t("cash.title")}
            description={t("cash.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("cash.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("cash.teachingTitle")}>
            {t("cash.teachingSummary")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);
const closed: PanelState = { open: false, pending: false, answered: null, error: null };

/**
 * Why ✦ cannot open now, or undefined (FAMA-42's rule): field problems block only a closed ✦, so
 * an open one can still be collapsed; a pending answer blocks it either way (S57 rule 12).
 */
function blockedReason(state: CashBudgetState, panel: PanelState, opened: boolean, t: CashText) {
  if (panel.pending) return t("cash.pending");
  if (state.result || opened) return undefined;
  return t(state.issues.size > 0 ? "cash.fixFields" : "cash.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "cashBudget") return undefined;
  // The panel captured this page's own target, so the input has the core's shape.
  return businessKey(panel.answered.company, scope.input as unknown as CashBudgetInput);
}

/** A value that belongs to one company: another company's reads as the initial one. */
function usePerCompany<T>(company: string, initial: T) {
  const [held, setHeld] = useState({ company, value: initial });
  const value = held.company === company ? held.value : initial;
  return [value, (next: T) => setHeld({ company, value: next })] as const;
}

type WorkspaceProps = { company: string; preferences: Preferences; t: CashText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside "Cash
 * budget": a changed input keeps the panel and marks its answer stale; another company starts
 * with no panel. Esc and the panel's own collapse reach the page through `onPanel` only, so
 * `opened` follows its closing report (S59 rule 20, row i).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useCashBudget();
  const [panel, setPanel] = usePerCompany<PanelState>(company, closed);
  const [opened, setOpened] = usePerCompany(company, false);
  const answered = answeredKey(panel);
  const stale = answered !== undefined && answered !== businessKey(company, state.input);
  const blocked = blockedReason(state, panel, opened, t);
  const reportPanel = (next: PanelState) => {
    setPanel(next);
    if (!next.open) setOpened(false);
  };
  return (
    <>
      <CashBudgetInputsCard state={state} t={t} />
      <section className="cash-results" aria-labelledby="cash-results">
        <div className="cash-head">
          <h3 id="cash-results">{t("cash.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "cashBudget", input: { ...state.input } },
            }}
            teaching={teaching}
            language={language}
            label={t("cash.explain")}
            ariaLabel={t("cash.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="cash-note">{blocked}</p>}
        <p className="cash-note">{t("cash.privacy")}</p>
        <div role="status" className="cash-stale">
          {stale ? t("cash.stale") : ""}
        </div>
        <p className="cash-note">{t("cash.assumptions")}</p>
        {state.result && <CashBudgetResult result={state.result} language={language} t={t} />}
      </section>
    </>
  );
}
