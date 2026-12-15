import type { CreditPolicyInput } from "@erp/core/contracts/credit-policy";
import { useState } from "react";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CreditPolicyInputsCard } from "./credit-policy-inputs.tsx";
import { type CreditPolicyText, creditPolicyText } from "./credit-policy-labels.ts";
import { CreditPolicyResult } from "./credit-policy-result.tsx";
import { businessKey, type CreditPolicyState, useCreditPolicy } from "./use-credit-policy.ts";
import "./credit-policy.css";

/**
 * FAMA-60 (D1232): MA-25's credit policy decision between the current and a proposed plan. A
 * teaching calculator: calculated in the browser as the inputs are typed; nothing is read from or
 * written to the books.
 */
export default function CreditPolicy({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = creditPolicyText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page cp">
          <PageHeader title={t("cp.title")} description={t("cp.description")} context={selector} />
          <MessageBar tone="info">{t("cp.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("cp.teachingTitle")}>
            {t("cp.teachingSummary")}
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
  state: CreditPolicyState,
  panel: PanelState,
  opened: boolean,
  t: CreditPolicyText,
) {
  if (panel.pending) return t("cp.pending");
  if (state.result || opened) return undefined;
  return t(state.issues.size > 0 ? "cp.fixFields" : "cp.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "creditPolicy") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  return businessKey(panel.answered.company, scope.input as unknown as CreditPolicyInput);
}

/** A value that belongs to one company: another company's reads as the initial one. */
function usePerCompany<T>(company: string, initial: T) {
  const [held, setHeld] = useState({ company, value: initial });
  const value = held.company === company ? held.value : initial;
  return [value, (next: T) => setHeld({ company, value: next })] as const;
}

type WorkspaceProps = { company: string; preferences: Preferences; t: CreditPolicyText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel. Esc and the panel's own collapse reach the page through `onPanel` only, so
 * `opened` follows its closing report (S59 rule 20, row i).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useCreditPolicy();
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
      <CreditPolicyInputsCard state={state} language={language} t={t} />
      <section className="cp-results" aria-labelledby="cp-results">
        <div className="cp-head">
          <h3 id="cp-results">{t("cp.title")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "creditPolicy", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("cp.explain")}
            ariaLabel={t("cp.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="cp-note">{blocked}</p>}
        <p className="cp-note">{t("cp.privacy")}</p>
        <div role="status" className="cp-stale">
          {stale ? t("cp.stale") : ""}
        </div>
        {state.result && <CreditPolicyResult result={state.result} language={language} t={t} />}
      </section>
    </>
  );
}
