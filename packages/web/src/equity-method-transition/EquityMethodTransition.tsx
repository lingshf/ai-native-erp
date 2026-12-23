import type { EquityMethodTransitionInput } from "@erp/core/contracts/equity-method-transition";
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
import { businessKey, fieldCodes } from "./equity-method-transition-form.ts";
import { EquityMethodTransitionInputsCard } from "./equity-method-transition-inputs.tsx";
import {
  type EquityMethodTransitionText,
  equityMethodTransitionPageText,
} from "./equity-method-transition-labels.ts";
import {
  EquityMethodTransitionResult,
  EquityMethodTransitionRules,
} from "./equity-method-transition-result.tsx";
import {
  type EquityMethodTransitionState,
  useEquityMethodTransition,
} from "./use-equity-method-transition.ts";
import { thisMonth } from "../ui/this-month.ts";
import "./equity-method-transition.css";

/**
 * FAMA-86 (D1331): FA-42's change from the cost to the equity method. A teaching calculator: calculated in the
 * browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function EquityMethodTransition({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = equityMethodTransitionPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page emt">
          <PageHeader
            title={t("emt.title")}
            description={t("emt.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("emt.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("emt.teachingTitle")}>
            {t("emt.teachingSummary")}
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
  state: EquityMethodTransitionState,
  panel: PanelState,
  t: EquityMethodTransitionText,
) {
  if (panel.pending) return t("emt.pending");
  if (state.result) return undefined;
  if (state.rules) return t("emt.outOfScope");
  return firstFieldReason(state, t, "emt");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "equityMethodTransition") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  const input = scope.input as unknown as EquityMethodTransitionInput;
  return businessKey(panel.answered.company, input, fieldCodes(input));
}

type WorkspaceProps = { company: string; preferences: Preferences; t: EquityMethodTransitionText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel.
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useEquityMethodTransition();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closedPanel);
  const answered = answeredKey(panel);
  const stale =
    answered !== undefined && answered !== businessKey(company, state.form, state.codes);
  const blocked = blockedReason(state, panel, t);
  return (
    <>
      <EquityMethodTransitionInputsCard state={state} language={language} t={t} />
      <section className="emt-results" aria-labelledby="emt-results">
        <div className="emt-head">
          <h3 id="emt-results">{t("emt.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "equityMethodTransition", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("emt.explain")}
            ariaLabel={t("emt.explain")}
            onPanel={setPanel}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="emt-note">{blocked}</p>}
        <p className="emt-note">{t("emt.privacy")}</p>
        <div role="status" className="emt-stale">
          {stale ? t("emt.stale") : ""}
        </div>
        {state.rules && <EquityMethodTransitionRules rules={state.rules} t={t} />}
        {state.result && (
          <EquityMethodTransitionResult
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
