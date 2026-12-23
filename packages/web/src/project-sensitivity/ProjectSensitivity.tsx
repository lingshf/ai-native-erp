import {
  type ProjectSensitivityInput,
  projectSensitivityTeaching,
} from "@erp/core/contracts/project-sensitivity";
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
import { businessKey, fieldCodes } from "./project-sensitivity-form.ts";
import { ProjectSensitivityInputsCard } from "./project-sensitivity-inputs.tsx";
import {
  type ProjectSensitivityText,
  projectSensitivityPageText,
} from "./project-sensitivity-labels.ts";
import {
  ProjectSensitivityResult,
  ProjectSensitivityRules,
} from "./project-sensitivity-result.tsx";
import { type ProjectSensitivityState, useProjectSensitivity } from "./use-project-sensitivity.ts";
import { thisMonth } from "../ui/this-month.ts";
import "./project-sensitivity.css";

/**
 * FAMA-87 (D1332): MA-40's investment project sensitivity analysis. A teaching calculator:
 * calculated in the browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function ProjectSensitivity({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = projectSensitivityPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page pjs">
          <PageHeader
            title={t("pjs.title")}
            description={t("pjs.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("pjs.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("pjs.teachingTitle")}>
            {projectSensitivityTeaching(language).join(language === "zh" ? "" : " ")}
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
 * A broken whole-set rule is out of scope; then the first field problem.
 */
function blockedReason(
  state: ProjectSensitivityState,
  panel: PanelState,
  t: ProjectSensitivityText,
) {
  if (panel.pending) return t("pjs.pending");
  if (state.result) return undefined;
  if (state.rules) return t("pjs.outOfScope");
  return firstFieldReason(state, t, "pjs");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "projectSensitivity") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  const input = scope.input as unknown as ProjectSensitivityInput;
  return businessKey(panel.answered.company, input, fieldCodes(input));
}

type WorkspaceProps = { company: string; preferences: Preferences; t: ProjectSensitivityText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel.
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useProjectSensitivity();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closedPanel);
  const answered = answeredKey(panel);
  const stale =
    answered !== undefined && answered !== businessKey(company, state.form, state.codes);
  const blocked = blockedReason(state, panel, t);
  return (
    <>
      <ProjectSensitivityInputsCard state={state} language={language} t={t} />
      <section className="pjs-results" aria-labelledby="pjs-results">
        <div className="pjs-head">
          <h3 id="pjs-results">{t("pjs.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "projectSensitivity", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("pjs.explain")}
            ariaLabel={t("pjs.explain")}
            onPanel={setPanel}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="pjs-note">{blocked}</p>}
        <p className="pjs-note">{t("pjs.privacy")}</p>
        <div role="status" className="pjs-stale">
          {stale ? t("pjs.stale") : ""}
        </div>
        {state.rules && <ProjectSensitivityRules rules={state.rules} t={t} />}
        {state.result && (
          <ProjectSensitivityResult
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
