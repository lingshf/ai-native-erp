import type { SustainableGrowthInput } from "@erp/core/contracts/sustainable-growth";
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
import { businessKey, fieldCodes } from "./sustainable-growth-form.ts";
import { SustainableGrowthInputsCard } from "./sustainable-growth-inputs.tsx";
import {
  type SustainableGrowthText,
  sustainableGrowthPageText,
} from "./sustainable-growth-labels.ts";
import { SustainableGrowthResult, SustainableGrowthRules } from "./sustainable-growth-result.tsx";
import { type SustainableGrowthState, useSustainableGrowth } from "./use-sustainable-growth.ts";
import "./sustainable-growth.css";

/**
 * FAMA-80 (D1316): MA-36's sustainable growth rate on closing equity. A teaching calculator:
 * calculated in the browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function SustainableGrowth({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = sustainableGrowthPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page sg">
          <PageHeader title={t("sg.title")} description={t("sg.description")} context={selector} />
          <MessageBar tone="info">{t("sg.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("sg.teachingTitle")}>
            {t("sg.teachingSummary")}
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
 * Return on equity × retention at or above 100% is out of scope, as in FA-38; then the first
 * field problem.
 */
function blockedReason(state: SustainableGrowthState, panel: PanelState, t: SustainableGrowthText) {
  if (panel.pending) return t("sg.pending");
  if (state.result) return undefined;
  if (state.rules) return t("sg.outOfScope");
  return firstFieldReason(state, t, "sg");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "sustainableGrowth") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  const input = scope.input as unknown as SustainableGrowthInput;
  return businessKey(panel.answered.company, input, fieldCodes(input));
}

type WorkspaceProps = { company: string; preferences: Preferences; t: SustainableGrowthText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel.
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useSustainableGrowth();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closed);
  const answered = answeredKey(panel);
  const stale =
    answered !== undefined && answered !== businessKey(company, state.form, state.codes);
  const blocked = blockedReason(state, panel, t);
  return (
    <>
      <SustainableGrowthInputsCard state={state} language={language} t={t} />
      <section className="sg-results" aria-labelledby="sg-results">
        <div className="sg-head">
          <h3 id="sg-results">{t("sg.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "sustainableGrowth", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("sg.explain")}
            ariaLabel={t("sg.explain")}
            onPanel={setPanel}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="sg-note">{blocked}</p>}
        <p className="sg-note">{t("sg.privacy")}</p>
        <div role="status" className="sg-stale">
          {stale ? t("sg.stale") : ""}
        </div>
        {state.rules && <SustainableGrowthRules rules={state.rules} t={t} />}
        {state.result && (
          <SustainableGrowthResult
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
