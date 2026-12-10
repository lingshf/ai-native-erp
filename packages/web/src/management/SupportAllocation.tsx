import { useState } from "react";
import type { SupportAllocationInput } from "@erp/core/contracts/support-allocation";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as VariableCosting: the preload lists match, which keeps the first screen
// within its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "./company-page.tsx";
import { SupportAllocationInputsCard } from "./support-allocation-inputs.tsx";
import { type SupportText, supportAllocationText } from "./support-allocation-labels.ts";
import { SupportAllocationResult } from "./support-allocation-result.tsx";
import {
  businessKey,
  type SupportAllocationState,
  useSupportAllocation,
} from "./use-support-allocation.ts";
import "./support-allocation.css";

/** MA-17's department names, shown on the page only (never sent). */
const sampleNames = {
  zh: { services: ["机修", "供电"], production: ["一车间", "二车间"] },
  en: { services: ["Maintenance", "Power"], production: ["Shop 1", "Shop 2"] },
} as const;

/**
 * FAMA-42 (D1120): MA-17's support department cost allocation by the direct, step-down and
 * reciprocal methods. A teaching calculator: calculated in the browser as the inputs are typed;
 * nothing is read from or written to the books.
 */
export default function SupportAllocation({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = supportAllocationText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page support">
          <PageHeader
            title={t("support.title")}
            description={t("support.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("support.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("support.teachingTitle")}>
            {t("support.teachingSummary")}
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
 * Why ✦ cannot open now, or undefined. Field problems block only a closed ✦ (D1115: `opened`
 * follows each click before the panel has loaded), so an open one can still be collapsed; a
 * pending answer blocks it either way (S57 rule 12).
 */
function blockedReason(
  state: SupportAllocationState,
  panel: PanelState,
  opened: boolean,
  t: SupportText,
) {
  if (panel.pending) return t("support.pending");
  if (state.result || opened) return undefined;
  return t(state.issues.size > 0 ? "support.fixFields" : "support.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "supportAllocation") return undefined;
  // The panel captured this page's own target, so the input has the core's shape.
  return businessKey(panel.answered.company, scope.input as unknown as SupportAllocationInput);
}

/** A value that belongs to one company: another company's reads as the initial one. */
function usePerCompany<T>(company: string, initial: T) {
  const [held, setHeld] = useState({ company, value: initial });
  const value = held.company === company ? held.value : initial;
  return [value, (next: T) => setHeld({ company, value: next })] as const;
}

type WorkspaceProps = { company: string; preferences: Preferences; t: SupportText };

/**
 * D933 ② precedent: no Calculate button — the result follows the inputs. One ✦ keyed by the
 * company beside "Three methods compared": a changed input keeps the panel and marks its answer
 * stale (task async table); another company starts with no panel.
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useSupportAllocation(sampleNames[language]);
  const [panel, setPanel] = usePerCompany<PanelState>(company, closed);
  const [opened, setOpened] = usePerCompany(company, false);
  const answered = answeredKey(panel);
  const stale = answered !== undefined && answered !== businessKey(company, state.input);
  const blocked = blockedReason(state, panel, opened, t);
  // Esc and the panel's own collapse close it without a click on ✦, so onToggle never hears of
  // it; the loaded panel's closing report does. Before the module loads it reports nothing, so a
  // click still counts at once (row h).
  const reportPanel = (next: PanelState) => {
    setPanel(next);
    if (!next.open) setOpened(false);
  };
  return (
    <>
      <SupportAllocationInputsCard state={state} language={language} t={t} />
      <section className="support-results" aria-labelledby="support-results">
        <div className="support-head">
          <h3 id="support-results">{t("support.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "supportAllocation", input: { ...state.input } },
            }}
            teaching={teaching}
            language={language}
            label={t("support.explain")}
            ariaLabel={t("support.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="support-note">{blocked}</p>}
        <p className="support-note">{t("support.privacy")}</p>
        <div role="status" className="support-stale">
          {stale ? t("support.stale") : ""}
        </div>
        {state.result && (
          <SupportAllocationResult
            result={state.result}
            serviceNames={state.form.services.map((row) => row.name)}
            productionNames={state.form.production.map((row) => row.name)}
            language={language}
            t={t}
          />
        )}
      </section>
    </>
  );
}
