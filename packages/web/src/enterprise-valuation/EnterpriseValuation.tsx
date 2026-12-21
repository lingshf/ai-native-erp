import type { EnterpriseValuationInput } from "@erp/core/contracts/enterprise-valuation";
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
import { businessKey, fieldCodes } from "./enterprise-valuation-form.ts";
import { EnterpriseValuationInputsCard } from "./enterprise-valuation-inputs.tsx";
import {
  type EnterpriseValuationText,
  enterpriseValuationPageText,
} from "./enterprise-valuation-labels.ts";
import {
  EnterpriseValuationResult,
  EnterpriseValuationRules,
} from "./enterprise-valuation-result.tsx";
import {
  type EnterpriseValuationState,
  useEnterpriseValuation,
} from "./use-enterprise-valuation.ts";
import "./enterprise-valuation.css";

/**
 * FAMA-73 (D1299): MA-32's enterprise valuation. A teaching calculator: calculated in the browser
 * as the inputs are typed; nothing is read from or written to the books.
 */
export default function EnterpriseValuation({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = enterpriseValuationPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page ev">
          <PageHeader title={t("ev.title")} description={t("ev.description")} context={selector} />
          <MessageBar tone="info">{t("ev.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("ev.teachingTitle")}>
            {t("ev.teachingSummary")}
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
 * A broken whole-set rule is out of scope, as in MA-31; then the first field problem.
 */
function blockedReason(
  state: EnterpriseValuationState,
  panel: PanelState,
  t: EnterpriseValuationText,
) {
  if (panel.pending) return t("ev.pending");
  if (state.result) return undefined;
  if (state.rules) return t("ev.outOfScope");
  return firstFieldReason(state, t, "ev");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "enterpriseValuation") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  const input = scope.input as unknown as EnterpriseValuationInput;
  return businessKey(panel.answered.company, input, fieldCodes(input));
}

type WorkspaceProps = { company: string; preferences: Preferences; t: EnterpriseValuationText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel.
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useEnterpriseValuation();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closed);
  const answered = answeredKey(panel);
  const stale =
    answered !== undefined && answered !== businessKey(company, state.form, state.codes);
  const blocked = blockedReason(state, panel, t);
  return (
    <>
      <EnterpriseValuationInputsCard state={state} language={language} t={t} />
      <section className="ev-results" aria-labelledby="ev-results">
        <div className="ev-head">
          <h3 id="ev-results">{t("ev.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "enterpriseValuation", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("ev.explain")}
            ariaLabel={t("ev.explain")}
            onPanel={setPanel}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="ev-note">{blocked}</p>}
        <p className="ev-note">{t("ev.privacy")}</p>
        <div role="status" className="ev-stale">
          {stale ? t("ev.stale") : ""}
        </div>
        {state.rules && <EnterpriseValuationRules rules={state.rules} t={t} />}
        {state.result && (
          <EnterpriseValuationResult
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
