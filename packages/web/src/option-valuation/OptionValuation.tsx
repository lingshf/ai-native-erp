import type { OptionValuationInput } from "@erp/core/contracts/option-valuation";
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
import { businessKey, fieldCodes } from "./option-valuation-form.ts";
import { OptionValuationInputsCard } from "./option-valuation-inputs.tsx";
import { type OptionValuationText, optionValuationPageText } from "./option-valuation-labels.ts";
import { OptionValuationResult, OptionValuationRules } from "./option-valuation-result.tsx";
import { type OptionValuationState, useOptionValuation } from "./use-option-valuation.ts";
import "./option-valuation.css";

/**
 * FAMA-78 (D1312): MA-35's single-period binomial option valuation. A teaching calculator:
 * calculated in the browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function OptionValuation({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = optionValuationPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page ov">
          <PageHeader title={t("ov.title")} description={t("ov.description")} context={selector} />
          <MessageBar tone="info">{t("ov.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("ov.teachingTitle")}>
            {t("ov.teachingSummary")}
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
 * A risk-free rate not below the up move is out of scope, as in FA-38; then the first field
 * problem.
 */
function blockedReason(state: OptionValuationState, panel: PanelState, t: OptionValuationText) {
  if (panel.pending) return t("ov.pending");
  if (state.result) return undefined;
  if (state.rules) return t("ov.outOfScope");
  return firstFieldReason(state, t, "ov");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "optionValuation") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  const input = scope.input as unknown as OptionValuationInput;
  return businessKey(panel.answered.company, input, fieldCodes(input));
}

type WorkspaceProps = { company: string; preferences: Preferences; t: OptionValuationText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel.
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useOptionValuation();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closed);
  const answered = answeredKey(panel);
  const stale =
    answered !== undefined && answered !== businessKey(company, state.form, state.codes);
  const blocked = blockedReason(state, panel, t);
  return (
    <>
      <OptionValuationInputsCard state={state} language={language} t={t} />
      <section className="ov-results" aria-labelledby="ov-results">
        <div className="ov-head">
          <h3 id="ov-results">{t("ov.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "optionValuation", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("ov.explain")}
            ariaLabel={t("ov.explain")}
            onPanel={setPanel}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="ov-note">{blocked}</p>}
        <p className="ov-note">{t("ov.privacy")}</p>
        <div role="status" className="ov-stale">
          {stale ? t("ov.stale") : ""}
        </div>
        {state.rules && <OptionValuationRules rules={state.rules} t={t} />}
        {state.result && (
          <OptionValuationResult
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
