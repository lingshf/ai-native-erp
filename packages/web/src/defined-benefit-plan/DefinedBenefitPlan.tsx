import type { DefinedBenefitPlanInput } from "@erp/core/contracts/defined-benefit-plan";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { useResetOnCompanyChange } from "../ui/use-reset-on-company-change.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { firstFieldReason } from "../management/calculator-page.ts";
import { businessKey, fieldCodes } from "./defined-benefit-plan-form.ts";
import { DefinedBenefitPlanInputsCard } from "./defined-benefit-plan-inputs.tsx";
import {
  type DefinedBenefitPlanText,
  definedBenefitPlanPageText,
} from "./defined-benefit-plan-labels.ts";
import {
  DefinedBenefitPlanResult,
  DefinedBenefitPlanRules,
} from "./defined-benefit-plan-result.tsx";
import { type DefinedBenefitPlanState, useDefinedBenefitPlan } from "./use-defined-benefit-plan.ts";
import "./defined-benefit-plan.css";

/**
 * FAMA-84 (D1326): FA-41's defined benefit plan. A teaching calculator: calculated in the
 * browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function DefinedBenefitPlan({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = definedBenefitPlanPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page dbp">
          <PageHeader
            title={t("dbp.title")}
            description={t("dbp.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("dbp.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("dbp.teachingTitle")}>
            {t("dbp.teachingSummary")}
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
 * Why ✦ cannot open now, or undefined (FAMA-42's rule): field problems block ✦, and the button
 * closes an open panel (D1273 ②); a pending answer comes first, so a waiting panel stays open.
 * A broken whole-set rule is out of scope; then the first field problem.
 */
function blockedReason(
  state: DefinedBenefitPlanState,
  panel: PanelState,
  t: DefinedBenefitPlanText,
) {
  if (panel.pending) return t("dbp.pending");
  if (state.result) return undefined;
  if (state.rules) return t("dbp.outOfScope");
  return firstFieldReason(state, t, "dbp");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "definedBenefitPlan") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  const input = scope.input as unknown as DefinedBenefitPlanInput;
  return businessKey(panel.answered.company, input, fieldCodes(input));
}

type WorkspaceProps = { company: string; preferences: Preferences; t: DefinedBenefitPlanText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel.
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useDefinedBenefitPlan();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closed);
  const answered = answeredKey(panel);
  const stale =
    answered !== undefined && answered !== businessKey(company, state.form, state.codes);
  const blocked = blockedReason(state, panel, t);
  return (
    <>
      <DefinedBenefitPlanInputsCard state={state} language={language} t={t} />
      <section className="dbp-results" aria-labelledby="dbp-results">
        <div className="dbp-head">
          <h3 id="dbp-results">{t("dbp.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "definedBenefitPlan", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("dbp.explain")}
            ariaLabel={t("dbp.explain")}
            onPanel={setPanel}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="dbp-note">{blocked}</p>}
        <p className="dbp-note">{t("dbp.privacy")}</p>
        <div role="status" className="dbp-stale">
          {stale ? t("dbp.stale") : ""}
        </div>
        {state.rules && <DefinedBenefitPlanRules rules={state.rules} t={t} />}
        {state.result && (
          <DefinedBenefitPlanResult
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
