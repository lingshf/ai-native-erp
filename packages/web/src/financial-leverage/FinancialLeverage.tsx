import type { FinancialLeverageInput } from "@erp/core/contracts/financial-leverage";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { useResetOnCompanyChange } from "../ui/use-reset-on-company-change.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { businessKey } from "./financial-leverage-form.ts";
import { FinancialLeverageInputsCard } from "./financial-leverage-inputs.tsx";
import {
  type FinancialLeverageText,
  financialLeveragePageText,
} from "./financial-leverage-labels.ts";
import { FinancialLeverageResult, FinancialLeverageRules } from "./financial-leverage-result.tsx";
import { type FinancialLeverageState, useFinancialLeverage } from "./use-financial-leverage.ts";
import "./financial-leverage.css";

/**
 * FAMA-65 (D1258): MA-27's financial leverage, total leverage and EPS indifference point. A
 * teaching calculator: calculated in the browser as the inputs are typed; nothing is read from or
 * written to the books.
 */
export default function FinancialLeverage({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = financialLeveragePageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page flv">
          <PageHeader
            title={t("flv.title")}
            description={t("flv.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("flv.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("flv.teachingTitle")}>
            {t("flv.teachingSummary")}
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
 * Why ✦ cannot open now, or undefined (FAMA-42's rule): field problems and the broken whole-set
 * rule block only a closed ✦, so an open one can still be collapsed (row i); a pending answer
 * blocks it either way.
 */
function blockedReason(
  state: FinancialLeverageState,
  panel: PanelState,
  opened: boolean,
  t: FinancialLeverageText,
) {
  if (panel.pending) return t("flv.pending");
  if (state.result || opened) return undefined;
  if (state.rules) return t("flv.outOfScope");
  return t(state.issues.size > 0 ? "flv.fixFields" : "flv.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "financialLeverage") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  return businessKey(panel.answered.company, scope.input as unknown as FinancialLeverageInput);
}

type WorkspaceProps = { company: string; preferences: Preferences; t: FinancialLeverageText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel (UI-19's shared reset). Esc and the panel's own collapse reach the page
 * through `onPanel` only, so `opened` follows its closing report (S59 rule 20, row i).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useFinancialLeverage();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closed);
  const [opened, setOpened] = useResetOnCompanyChange(company, false);
  const answered = answeredKey(panel);
  const stale = answered !== undefined && answered !== businessKey(company, state.form);
  const blocked = blockedReason(state, panel, opened, t);
  const reportPanel = (next: PanelState) => {
    setPanel(next);
    if (!next.open) setOpened(false);
  };
  return (
    <>
      <FinancialLeverageInputsCard state={state} language={language} t={t} />
      <section className="flv-results" aria-labelledby="flv-results">
        <div className="flv-head">
          <h3 id="flv-results">{t("flv.title")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "financialLeverage", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("flv.explain")}
            ariaLabel={t("flv.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="flv-note">{blocked}</p>}
        <p className="flv-note">{t("flv.privacy")}</p>
        <div role="status" className="flv-stale">
          {stale ? t("flv.stale") : ""}
        </div>
        {state.rules && <FinancialLeverageRules rules={state.rules} t={t} />}
        {state.result && (
          <FinancialLeverageResult result={state.result} language={language} t={t} />
        )}
      </section>
    </>
  );
}
