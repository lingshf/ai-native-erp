import {
  type WorkingCapitalFinancingInput,
  workingCapitalFinancingTeaching,
} from "@erp/core/contracts/working-capital-financing";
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
import { businessKey, fieldCodes } from "./working-capital-financing-form.ts";
import { WorkingCapitalFinancingInputsCard } from "./working-capital-financing-inputs.tsx";
import {
  type WorkingCapitalFinancingText,
  workingCapitalFinancingPageText,
} from "./working-capital-financing-labels.ts";
import {
  WorkingCapitalFinancingResult,
  WorkingCapitalFinancingRules,
} from "./working-capital-financing-result.tsx";
import {
  type WorkingCapitalFinancingState,
  useWorkingCapitalFinancing,
} from "./use-working-capital-financing.ts";
import { thisMonth } from "../ui/this-month.ts";
import "./working-capital-financing.css";

/**
 * FAMA-91 (D1341): MA-42's working capital financing strategy — temporary debt, idle funds and
 * the long-term funding ratio at the trough and the peak, and the strategy the trough ratio
 * shows. A teaching calculator: calculated in the browser as the inputs are typed; nothing is
 * read from or written to the books.
 */
export default function WorkingCapitalFinancing({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = workingCapitalFinancingPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page wcf">
          <PageHeader
            title={t("wcf.title")}
            description={t("wcf.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("wcf.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("wcf.teachingTitle")}>
            {workingCapitalFinancingTeaching(language).join(language === "zh" ? "" : " ")}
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
  state: WorkingCapitalFinancingState,
  panel: PanelState,
  t: WorkingCapitalFinancingText,
) {
  if (panel.pending) return t("wcf.pending");
  if (state.result) return undefined;
  if (state.rules) return t("wcf.outOfScope");
  return firstFieldReason(state, t, "wcf");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "workingCapitalFinancing") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  const input = scope.input as unknown as WorkingCapitalFinancingInput;
  return businessKey(panel.answered.company, input, fieldCodes(input));
}

type WorkspaceProps = {
  company: string;
  preferences: Preferences;
  t: WorkingCapitalFinancingText;
};

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel.
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useWorkingCapitalFinancing();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closedPanel);
  const answered = answeredKey(panel);
  const stale =
    answered !== undefined && answered !== businessKey(company, state.form, state.codes);
  const blocked = blockedReason(state, panel, t);
  return (
    <>
      <WorkingCapitalFinancingInputsCard state={state} language={language} t={t} />
      <section className="wcf-results" aria-labelledby="wcf-results">
        <div className="wcf-head">
          <h3 id="wcf-results">{t("wcf.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "workingCapitalFinancing", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("wcf.explain")}
            ariaLabel={t("wcf.explain")}
            onPanel={setPanel}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="wcf-note">{blocked}</p>}
        <p className="wcf-note">{t("wcf.privacy")}</p>
        <div role="status" className="wcf-stale">
          {stale ? t("wcf.stale") : ""}
        </div>
        {state.rules && <WorkingCapitalFinancingRules rules={state.rules} t={t} />}
        {state.result && (
          <WorkingCapitalFinancingResult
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
