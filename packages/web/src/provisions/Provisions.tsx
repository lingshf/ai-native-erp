import type { ProvisionInput } from "@erp/core/contracts/provisions";
import { useState } from "react";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as EarningsPerShare: the preload lists match, which keeps the first screen
// within its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { ProvisionsInputsCard } from "./provisions-inputs.tsx";
import { type ProvisionsText, provisionsText } from "./provisions-labels.ts";
import { ProvisionsResult } from "./provisions-result.tsx";
import { businessKey, type ProvisionsState, useProvisions } from "./use-provisions.ts";
import "./provisions.css";

/**
 * FAMA-48 (D1141): FA-24's provision or contingent liability: the tier by the likelihood of an
 * outflow, the best estimate, its present value and a separate reimbursement asset. A teaching
 * calculator: calculated in the browser as the inputs are typed; nothing is read from or written
 * to the books.
 */
export default function Provisions({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = provisionsText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page prov">
          <PageHeader
            title={t("prov.title")}
            description={t("prov.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("prov.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("prov.teachingTitle")}>
            {t("prov.teachingSummary")}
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
 * Why ✦ cannot open now, or undefined (FAMA-42's rule): field problems and a tie block only a
 * closed ✦, so an open one can still be collapsed; a pending answer blocks it either way.
 */
function blockedReason(
  state: ProvisionsState,
  panel: PanelState,
  opened: boolean,
  t: ProvisionsText,
) {
  if (panel.pending) return t("prov.pending");
  if (state.result?.status === "calculated" || opened) return undefined;
  return t(state.issues.size > 0 || state.result ? "prov.fixFields" : "prov.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "provisions") return undefined;
  // The panel captured this page's own target, so the input has the core's shape.
  return businessKey(panel.answered.company, scope.input as unknown as ProvisionInput);
}

/** A value that belongs to one company: another company's reads as the initial one. */
function usePerCompany<T>(company: string, initial: T) {
  const [held, setHeld] = useState({ company, value: initial });
  const value = held.company === company ? held.value : initial;
  return [value, (next: T) => setHeld({ company, value: next })] as const;
}

type WorkspaceProps = { company: string; preferences: Preferences; t: ProvisionsText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside
 * "Provision": a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel. Esc and the panel's own collapse reach the page through `onPanel` only,
 * so `opened` follows its closing report (S59 rule 20, row i).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useProvisions();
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
      <ProvisionsInputsCard state={state} language={language} t={t} />
      <section className="prov-results" aria-labelledby="prov-results">
        <div className="prov-head">
          <h3 id="prov-results">{t("prov.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "provisions", input: { ...state.input } },
            }}
            teaching={teaching}
            language={language}
            label={t("prov.explain")}
            ariaLabel={t("prov.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="prov-note">{blocked}</p>}
        <p className="prov-note">{t("prov.privacy")}</p>
        <div role="status" className="prov-stale">
          {stale ? t("prov.stale") : ""}
        </div>
        {state.result && (
          <ProvisionsResult input={state.input} result={state.result} language={language} t={t} />
        )}
      </section>
    </>
  );
}
