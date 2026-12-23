import {
  type ManagerialStatementAnalysisInput,
  managerialStatementAnalysisTeaching,
} from "@erp/core/contracts/managerial-statement-analysis";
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
import { businessKey, fieldCodes } from "./managerial-statement-analysis-form.ts";
import { ManagerialStatementAnalysisInputsCard } from "./managerial-statement-analysis-inputs.tsx";
import {
  type ManagerialStatementAnalysisText,
  managerialStatementAnalysisPageText,
} from "./managerial-statement-analysis-labels.ts";
import {
  ManagerialStatementAnalysisResult,
  ManagerialStatementAnalysisRules,
} from "./managerial-statement-analysis-result.tsx";
import {
  type ManagerialStatementAnalysisState,
  useManagerialStatementAnalysis,
} from "./use-managerial-statement-analysis.ts";
import { thisMonth } from "../ui/this-month.ts";
import "./managerial-statement-analysis.css";

/**
 * FAMA-89 (D1337): MA-41's managerial statement analysis — the improved DuPont system and the
 * chain substitution of ROE's change. A teaching calculator: calculated in the browser as the
 * inputs are typed; nothing is read from or written to the books.
 */
export default function ManagerialStatementAnalysis({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = managerialStatementAnalysisPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page msa">
          <PageHeader
            title={t("msa.title")}
            description={t("msa.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("msa.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("msa.teachingTitle")}>
            {managerialStatementAnalysisTeaching(language).join(language === "zh" ? "" : " ")}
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
  state: ManagerialStatementAnalysisState,
  panel: PanelState,
  t: ManagerialStatementAnalysisText,
) {
  if (panel.pending) return t("msa.pending");
  if (state.result) return undefined;
  if (state.rules) return t("msa.outOfScope");
  return firstFieldReason(state, t, "msa");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "managerialStatementAnalysis") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  const input = scope.input as unknown as ManagerialStatementAnalysisInput;
  return businessKey(panel.answered.company, input, fieldCodes(input));
}

type WorkspaceProps = {
  company: string;
  preferences: Preferences;
  t: ManagerialStatementAnalysisText;
};

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel.
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useManagerialStatementAnalysis();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closedPanel);
  const answered = answeredKey(panel);
  const stale =
    answered !== undefined && answered !== businessKey(company, state.form, state.codes);
  const blocked = blockedReason(state, panel, t);
  return (
    <>
      <ManagerialStatementAnalysisInputsCard state={state} language={language} t={t} />
      <section className="msa-results" aria-labelledby="msa-results">
        <div className="msa-head">
          <h3 id="msa-results">{t("msa.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "managerialStatementAnalysis", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("msa.explain")}
            ariaLabel={t("msa.explain")}
            onPanel={setPanel}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="msa-note">{blocked}</p>}
        <p className="msa-note">{t("msa.privacy")}</p>
        <div role="status" className="msa-stale">
          {stale ? t("msa.stale") : ""}
        </div>
        {state.rules && <ManagerialStatementAnalysisRules rules={state.rules} t={t} />}
        {state.result && (
          <ManagerialStatementAnalysisResult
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
