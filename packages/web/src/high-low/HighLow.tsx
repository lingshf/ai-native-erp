import type { HighLowInput } from "@erp/core/contracts/high-low";
import { useState } from "react";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as Borrowing costs: the preload lists match, which keeps the first screen
// within its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { HighLowInputsCard } from "./high-low-inputs.tsx";
import { type HighLowText, highLowText } from "./high-low-labels.ts";
import { HighLowResult, HighLowTieNote } from "./high-low-result.tsx";
import { businessKey, type HighLowState, useHighLow, wireInput } from "./use-high-low.ts";
import "./high-low.css";

/**
 * FAMA-51 (D1166): MA-21's high-low method: the periods of highest and lowest activity split a
 * mixed cost into y = a + b·x, and a forecast activity gives y0 from the unrounded a and b. A
 * teaching calculator: calculated in the browser as the inputs are typed; nothing is read from
 * or written to the books.
 */
export default function HighLow({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = highLowText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page hl">
          <PageHeader title={t("hl.title")} description={t("hl.description")} context={selector} />
          <MessageBar tone="info">{t("hl.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("hl.teachingTitle")}>
            {t("hl.teachingSummary")}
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
 * Why ✦ cannot open now, or undefined (FAMA-42's rule): field problems and a `tie` block only a
 * closed ✦, so an open one can still be collapsed (row i); a pending answer blocks it either way.
 */
function blockedReason(state: HighLowState, panel: PanelState, opened: boolean, t: HighLowText) {
  if (panel.pending) return t("hl.pending");
  if (state.result || opened) return undefined;
  return t(state.issues.size > 0 || state.tie ? "hl.fixFields" : "hl.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "highLow") return undefined;
  // The panel captured this page's own target, so the input has the core's shape.
  return businessKey(panel.answered.company, scope.input as unknown as HighLowInput);
}

/** A value that belongs to one company: another company's reads as the initial one. */
function usePerCompany<T>(company: string, initial: T) {
  const [held, setHeld] = useState({ company, value: initial });
  const value = held.company === company ? held.value : initial;
  return [value, (next: T) => setHeld({ company, value: next })] as const;
}

type WorkspaceProps = { company: string; preferences: Preferences; t: HighLowText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside
 * "High-low method": a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel. Esc and the panel's own collapse reach the page through `onPanel` only,
 * so `opened` follows its closing report (S59 rule 20, row i).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useHighLow();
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
      <HighLowInputsCard state={state} language={language} t={t} />
      <section className="hl-results" aria-labelledby="hl-results">
        <div className="hl-head">
          <h3 id="hl-results">{t("hl.title")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "highLow", input: wireInput(state.input) },
            }}
            teaching={teaching}
            language={language}
            label={t("hl.explain")}
            ariaLabel={t("hl.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="hl-note">{blocked}</p>}
        <p className="hl-note">{t("hl.privacy")}</p>
        <div role="status" className="hl-stale">
          {stale ? t("hl.stale") : ""}
        </div>
        {state.tie && <HighLowTieNote tie={state.tie} language={language} t={t} />}
        {state.result && <HighLowResult result={state.result} language={language} t={t} />}
      </section>
    </>
  );
}
