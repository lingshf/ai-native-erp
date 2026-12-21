import type { BusinessCombinationInput } from "@erp/core/contracts/business-combination";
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
import { businessKey, fieldCodes } from "./business-combination-form.ts";
import { BusinessCombinationInputsCard } from "./business-combination-inputs.tsx";
import {
  type BusinessCombinationText,
  businessCombinationPageText,
} from "./business-combination-labels.ts";
import { BusinessCombinationResult } from "./business-combination-result.tsx";
import {
  type BusinessCombinationState,
  useBusinessCombination,
} from "./use-business-combination.ts";
import "./business-combination.css";

/**
 * FAMA-79 (D1315): FA-39's business combination. A teaching calculator: calculated in the
 * browser as the inputs are typed; nothing is read from or written to the books, and the entry
 * is shown only.
 */
export default function BusinessCombination({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = businessCombinationPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page bcm">
          <PageHeader
            title={t("bcm.title")}
            description={t("bcm.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("bcm.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("bcm.teachingTitle")}>
            {t("bcm.teachingSummary")}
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
 * With no whole-set rule, only the first field problem is left.
 */
function blockedReason(
  state: BusinessCombinationState,
  panel: PanelState,
  t: BusinessCombinationText,
) {
  if (panel.pending) return t("bcm.pending");
  if (state.result) return undefined;
  return firstFieldReason(state, t, "bcm");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "businessCombination") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  const input = scope.input as unknown as BusinessCombinationInput;
  return businessKey(panel.answered.company, input, fieldCodes(input));
}

type WorkspaceProps = { company: string; preferences: Preferences; t: BusinessCombinationText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel.
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useBusinessCombination();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closed);
  const answered = answeredKey(panel);
  const stale =
    answered !== undefined && answered !== businessKey(company, state.form, state.codes);
  const blocked = blockedReason(state, panel, t);
  return (
    <>
      <BusinessCombinationInputsCard state={state} language={language} t={t} />
      <section className="bcm-results" aria-labelledby="bcm-results">
        <div className="bcm-head">
          <h3 id="bcm-results">{t("bcm.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "businessCombination", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("bcm.explain")}
            ariaLabel={t("bcm.explain")}
            onPanel={setPanel}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="bcm-note">{blocked}</p>}
        <p className="bcm-note">{t("bcm.privacy")}</p>
        <div role="status" className="bcm-stale">
          {stale ? t("bcm.stale") : ""}
        </div>
        {state.result && (
          <BusinessCombinationResult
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
