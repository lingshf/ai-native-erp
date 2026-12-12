import type { GovernmentGrantInput } from "@erp/core/contracts/government-grant";
import { useState } from "react";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { GovernmentGrantInputsCard } from "./government-grant-inputs.tsx";
import { type GovernmentGrantText, governmentGrantText } from "./government-grant-labels.ts";
import { GovernmentGrantResult } from "./government-grant-result.tsx";
import {
  businessKey,
  type GovernmentGrantState,
  useGovernmentGrant,
} from "./use-government-grant.ts";
import "./government-grant.css";

/**
 * FAMA-52 (D1173): FA-26's asset-related government grant, the gross and the net method year by
 * year. A teaching calculator: calculated in the browser as the inputs are typed; nothing is read
 * from or written to the books.
 */
export default function GovernmentGrant({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = governmentGrantText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page gg">
          <PageHeader title={t("gg.title")} description={t("gg.description")} context={selector} />
          <MessageBar tone="info">{t("gg.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("gg.teachingTitle")}>
            {t("gg.teachingSummary")}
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
 * Why ✦ cannot open now, or undefined (FAMA-42's rule): field problems (`grant_exceeds` too) block
 * only a closed ✦, so an open one can still be collapsed (row i); a pending answer blocks it
 * either way.
 */
function blockedReason(
  state: GovernmentGrantState,
  panel: PanelState,
  opened: boolean,
  t: GovernmentGrantText,
) {
  if (panel.pending) return t("gg.pending");
  if (state.result || opened) return undefined;
  return t(state.issues.size > 0 ? "gg.fixFields" : "gg.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "governmentGrant") return undefined;
  // The panel captured this page's own target, so the input has the core's shape.
  return businessKey(panel.answered.company, scope.input as unknown as GovernmentGrantInput);
}

/** A value that belongs to one company: another company's reads as the initial one. */
function usePerCompany<T>(company: string, initial: T) {
  const [held, setHeld] = useState({ company, value: initial });
  const value = held.company === company ? held.value : initial;
  return [value, (next: T) => setHeld({ company, value: next })] as const;
}

type WorkspaceProps = { company: string; preferences: Preferences; t: GovernmentGrantText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside
 * "Government grants": a changed input keeps the panel and marks its answer stale; another
 * company starts with no panel. Esc and the panel's own collapse reach the page through `onPanel`
 * only, so `opened` follows its closing report (S59 rule 20, row i).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useGovernmentGrant();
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
      <GovernmentGrantInputsCard state={state} language={language} t={t} />
      <section className="gg-results" aria-labelledby="gg-results">
        <div className="gg-head">
          <h3 id="gg-results">{t("gg.title")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "governmentGrant", input: { ...state.input } },
            }}
            teaching={teaching}
            language={language}
            label={t("gg.explain")}
            ariaLabel={t("gg.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="gg-note">{blocked}</p>}
        <p className="gg-note">{t("gg.privacy")}</p>
        <div role="status" className="gg-stale">
          {stale ? t("gg.stale") : ""}
        </div>
        {state.result && (
          <GovernmentGrantResult
            result={state.result}
            input={state.input}
            language={language}
            t={t}
          />
        )}
      </section>
    </>
  );
}
