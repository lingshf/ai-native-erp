import type { EconomicValueAddedInput } from "@erp/core/contracts/economic-value-added";
import { useState } from "react";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { EconomicValueAddedInputsCard } from "./economic-value-added-inputs.tsx";
import {
  type EconomicValueAddedText,
  economicValueAddedText,
} from "./economic-value-added-labels.ts";
import { EconomicValueAddedResult } from "./economic-value-added-result.tsx";
import {
  businessKey,
  type EconomicValueAddedState,
  useEconomicValueAdded,
} from "./use-economic-value-added.ts";
import "./economic-value-added.css";

/**
 * FAMA-57 (D1213): MA-24's economic value added on the simplified basis. A teaching calculator:
 * calculated in the browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function EconomicValueAdded({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = economicValueAddedText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page eva">
          <PageHeader
            title={t("eva.title")}
            description={t("eva.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("eva.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("eva.teachingTitle")}>
            {t("eva.teachingSummary")}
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
  state: EconomicValueAddedState,
  panel: PanelState,
  opened: boolean,
  t: EconomicValueAddedText,
) {
  if (panel.pending) return t("eva.pending");
  if (state.result || opened) return undefined;
  return t(state.issues.size > 0 ? "eva.fixFields" : "eva.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "economicValueAdded") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  return businessKey(panel.answered.company, scope.input as unknown as EconomicValueAddedInput);
}

/** A value that belongs to one company: another company's reads as the initial one. */
function usePerCompany<T>(company: string, initial: T) {
  const [held, setHeld] = useState({ company, value: initial });
  const value = held.company === company ? held.value : initial;
  return [value, (next: T) => setHeld({ company, value: next })] as const;
}

type WorkspaceProps = { company: string; preferences: Preferences; t: EconomicValueAddedText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel. Esc and the panel's own collapse reach the page through `onPanel` only, so
 * `opened` follows its closing report (S59 rule 20, row i).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useEconomicValueAdded();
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
      <EconomicValueAddedInputsCard state={state} language={language} t={t} />
      <section className="eva-results" aria-labelledby="eva-results">
        <div className="eva-head">
          <h3 id="eva-results">{t("eva.title")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "economicValueAdded", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("eva.explain")}
            ariaLabel={t("eva.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="eva-note">{blocked}</p>}
        <p className="eva-note">{t("eva.privacy")}</p>
        <div role="status" className="eva-stale">
          {stale ? t("eva.stale") : ""}
        </div>
        {state.result && (
          <EconomicValueAddedResult
            result={state.result}
            input={state.form}
            language={language}
            t={t}
          />
        )}
      </section>
    </>
  );
}
