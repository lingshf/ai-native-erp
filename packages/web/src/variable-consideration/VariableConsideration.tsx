import type { VariableConsiderationInput } from "@erp/core/contracts/variable-consideration";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
import { closedPanel } from "../ai-interpret/closed-panel.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { useResetOnCompanyChange } from "../ui/use-reset-on-company-change.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { firstFieldReason } from "../management/calculator-page.ts";
import { businessKey, fieldCodes } from "./variable-consideration-form.ts";
import { VariableConsiderationInputsCard } from "./variable-consideration-inputs.tsx";
import {
  type VariableConsiderationText,
  variableConsiderationPageText,
} from "./variable-consideration-labels.ts";
import {
  VariableConsiderationResult,
  VariableConsiderationRules,
} from "./variable-consideration-result.tsx";
import {
  type VariableConsiderationState,
  useVariableConsideration,
} from "./use-variable-consideration.ts";
import { thisMonth } from "../ui/this-month.ts";
import "./variable-consideration.css";

/**
 * FAMA-90 (D1340): FA-44's variable consideration. A teaching calculator: calculated in the
 * browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function VariableConsideration({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = variableConsiderationPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page vc">
          <PageHeader title={t("vc.title")} description={t("vc.description")} context={selector} />
          <MessageBar tone="info">{t("vc.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("vc.teachingTitle")}>
            {t("vc.teachingSummary")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

/**
 * Why ✦ cannot open now, or undefined (FAMA-42's rule): field problems block ✦, and the button
 * closes an open panel (D1273 ②); a pending answer comes first, so a waiting panel stays open.
 * A broken whole-set rule is out of scope; then the first field problem (D1280 ②).
 */
function blockedReason(
  state: VariableConsiderationState,
  panel: PanelState,
  t: VariableConsiderationText,
) {
  if (panel.pending) return t("vc.pending");
  if (state.result) return undefined;
  if (state.rules) return t("vc.outOfScope");
  return firstFieldReason(state, t, "vc");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "variableConsideration") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  const input = scope.input as unknown as VariableConsiderationInput;
  return businessKey(panel.answered.company, input, fieldCodes(input));
}

type WorkspaceProps = { company: string; preferences: Preferences; t: VariableConsiderationText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel.
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useVariableConsideration();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closedPanel);
  const answered = answeredKey(panel);
  const stale =
    answered !== undefined && answered !== businessKey(company, state.form, state.codes);
  const blocked = blockedReason(state, panel, t);
  return (
    <>
      <VariableConsiderationInputsCard state={state} language={language} t={t} />
      <section className="vc-results" aria-labelledby="vc-results">
        <div className="vc-head">
          <h3 id="vc-results">{t("vc.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "variableConsideration", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("vc.explain")}
            ariaLabel={t("vc.explain")}
            onPanel={setPanel}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="vc-note">{blocked}</p>}
        <p className="vc-note">{t("vc.privacy")}</p>
        <div role="status" className="vc-stale">
          {stale ? t("vc.stale") : ""}
        </div>
        {state.rules && <VariableConsiderationRules rules={state.rules} t={t} />}
        {state.result && (
          <VariableConsiderationResult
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
