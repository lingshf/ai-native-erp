import type { DebtRestructuringInput } from "@erp/core/contracts/debt-restructuring";
import { useState } from "react";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { businessKey } from "./debt-restructuring-form.ts";
import { DebtRestructuringInputsCard } from "./debt-restructuring-inputs.tsx";
import {
  type DebtRestructuringText,
  debtRestructuringPageText,
} from "./debt-restructuring-labels.ts";
import { DebtRestructuringResult } from "./debt-restructuring-result.tsx";
import { type DebtRestructuringState, useDebtRestructuring } from "./use-debt-restructuring.ts";
import "./debt-restructuring.css";

/**
 * FAMA-59 (D1225): FA-30's debt restructuring (CAS 12). A teaching calculator: calculated in the
 * browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function DebtRestructuring({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = debtRestructuringPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page dr">
          <PageHeader title={t("dr.title")} description={t("dr.description")} context={selector} />
          <MessageBar tone="info">{t("dr.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("dr.teachingTitle")}>
            {t("dr.teachingSummary")}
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
  state: DebtRestructuringState,
  panel: PanelState,
  opened: boolean,
  t: DebtRestructuringText,
) {
  if (panel.pending) return t("dr.pending");
  if (state.result || opened) return undefined;
  return t(state.issues.size > 0 ? "dr.fixFields" : "dr.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "debtRestructuring") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  return businessKey(panel.answered.company, scope.input as unknown as DebtRestructuringInput);
}

/** A value that belongs to one company: another company's reads as the initial one. */
function usePerCompany<T>(company: string, initial: T) {
  const [held, setHeld] = useState({ company, value: initial });
  const value = held.company === company ? held.value : initial;
  return [value, (next: T) => setHeld({ company, value: next })] as const;
}

type WorkspaceProps = { company: string; preferences: Preferences; t: DebtRestructuringText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input or method keeps the panel and marks its answer stale; another
 * company starts with no panel. Esc and the panel's own collapse reach the page through `onPanel`
 * only, so `opened` follows its closing report (S59 rule 20, row i).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useDebtRestructuring();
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
      <DebtRestructuringInputsCard state={state} language={language} t={t} />
      <section className="dr-results" aria-labelledby="dr-results">
        <div className="dr-head">
          <h3 id="dr-results">{t("dr.title")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "debtRestructuring", input: { ...state.input } },
            }}
            teaching={teaching}
            language={language}
            label={t("dr.explain")}
            ariaLabel={t("dr.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="dr-note">{blocked}</p>}
        <p className="dr-note">{t("dr.privacy")}</p>
        <div role="status" className="dr-stale">
          {stale ? t("dr.stale") : ""}
        </div>
        {state.result && (
          <DebtRestructuringResult result={state.result} language={language} t={t} />
        )}
      </section>
    </>
  );
}
