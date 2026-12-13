import type { CostOfCapitalInput } from "@erp/core/contracts/cost-of-capital";
import { useState } from "react";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CostOfCapitalInputsCard } from "./cost-of-capital-inputs.tsx";
import { type CostOfCapitalText, costOfCapitalText } from "./cost-of-capital-labels.ts";
import { CostOfCapitalResult } from "./cost-of-capital-result.tsx";
import { businessKey, type CostOfCapitalState, useCostOfCapital } from "./use-cost-of-capital.ts";
import "./cost-of-capital.css";

/**
 * FAMA-56 (D1195): MA-23's weighted average cost of capital with two estimates of the cost of
 * equity. A teaching calculator: calculated in the browser as the inputs are typed; nothing is
 * read from or written to the books.
 */
export default function CostOfCapital({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = costOfCapitalText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page coc">
          <PageHeader
            title={t("coc.title")}
            description={t("coc.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("coc.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("coc.teachingTitle")}>
            {t("coc.teachingSummary")}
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
  state: CostOfCapitalState,
  panel: PanelState,
  opened: boolean,
  t: CostOfCapitalText,
) {
  if (panel.pending) return t("coc.pending");
  if (state.result || opened) return undefined;
  return t(state.issues.size > 0 ? "coc.fixFields" : "coc.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "costOfCapital") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  return businessKey(panel.answered.company, scope.input as unknown as CostOfCapitalInput);
}

/** A value that belongs to one company: another company's reads as the initial one. */
function usePerCompany<T>(company: string, initial: T) {
  const [held, setHeld] = useState({ company, value: initial });
  const value = held.company === company ? held.value : initial;
  return [value, (next: T) => setHeld({ company, value: next })] as const;
}

type WorkspaceProps = { company: string; preferences: Preferences; t: CostOfCapitalText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel. Esc and the panel's own collapse reach the page through `onPanel` only, so
 * `opened` follows its closing report (S59 rule 20, row i).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useCostOfCapital();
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
      <CostOfCapitalInputsCard state={state} language={language} t={t} />
      <section className="coc-results" aria-labelledby="coc-results">
        <div className="coc-head">
          <h3 id="coc-results">{t("coc.title")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "costOfCapital", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("coc.explain")}
            ariaLabel={t("coc.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="coc-note">{blocked}</p>}
        <p className="coc-note">{t("coc.privacy")}</p>
        <div role="status" className="coc-stale">
          {stale ? t("coc.stale") : ""}
        </div>
        {state.result && (
          <CostOfCapitalResult result={state.result} input={state.form} language={language} t={t} />
        )}
      </section>
    </>
  );
}
