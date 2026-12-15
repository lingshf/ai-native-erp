import type { OptimalCashBalanceInput } from "@erp/core/contracts/optimal-cash-balance";
import { useState } from "react";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { OptimalCashBalanceInputsCard } from "./optimal-cash-balance-inputs.tsx";
import {
  type OptimalCashBalanceText,
  optimalCashBalanceText,
} from "./optimal-cash-balance-labels.ts";
import { OptimalCashBalanceResult } from "./optimal-cash-balance-result.tsx";
import {
  businessKey,
  type OptimalCashBalanceState,
  useOptimalCashBalance,
} from "./use-optimal-cash-balance.ts";
import "./optimal-cash-balance.css";

/**
 * FAMA-61 (D1233): MA-26's optimal cash balance on the inventory (Baumol) model. A teaching
 * calculator: calculated in the browser as the inputs are typed; nothing is read from or written
 * to the books.
 */
export default function OptimalCashBalance({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = optimalCashBalanceText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page ocb">
          <PageHeader
            title={t("ocb.title")}
            description={t("ocb.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("ocb.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("ocb.teachingTitle")}>
            {t("ocb.teachingSummary")}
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
 * an open one can still be collapsed (row i); a pending answer blocks it either way.
 */
function blockedReason(
  state: OptimalCashBalanceState,
  panel: PanelState,
  opened: boolean,
  t: OptimalCashBalanceText,
) {
  if (panel.pending) return t("ocb.pending");
  if (state.result || opened) return undefined;
  return t(state.issues.size > 0 ? "ocb.fixFields" : "ocb.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "optimalCashBalance") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  return businessKey(panel.answered.company, scope.input as unknown as OptimalCashBalanceInput);
}

/** A value that belongs to one company: another company's reads as the initial one. */
function usePerCompany<T>(company: string, initial: T) {
  const [held, setHeld] = useState({ company, value: initial });
  const value = held.company === company ? held.value : initial;
  return [value, (next: T) => setHeld({ company, value: next })] as const;
}

type WorkspaceProps = { company: string; preferences: Preferences; t: OptimalCashBalanceText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel. Esc and the panel's own collapse reach the page through `onPanel` only, so
 * `opened` follows its closing report (S59 rule 20, row i).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useOptimalCashBalance();
  const [panel, setPanel] = usePerCompany<PanelState>(company, closed);
  const [opened, setOpened] = usePerCompany(company, false);
  const answered = answeredKey(panel);
  const stale = answered !== undefined && answered !== businessKey(company, state.form);
  const blocked = blockedReason(state, panel, opened, t);
  const reportPanel = (next: PanelState) => {
    setPanel(next);
    if (!next.open) setOpened(false);
  };
  return (
    <>
      <OptimalCashBalanceInputsCard state={state} language={language} t={t} />
      <section className="ocb-results" aria-labelledby="ocb-results">
        <div className="ocb-head">
          <h3 id="ocb-results">{t("ocb.title")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "optimalCashBalance", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("ocb.explain")}
            ariaLabel={t("ocb.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="ocb-note">{blocked}</p>}
        <p className="ocb-note">{t("ocb.privacy")}</p>
        <div role="status" className="ocb-stale">
          {stale ? t("ocb.stale") : ""}
        </div>
        {state.result && (
          <OptimalCashBalanceResult result={state.result} language={language} t={t} />
        )}
      </section>
    </>
  );
}
