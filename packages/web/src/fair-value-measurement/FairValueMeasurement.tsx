import type { FairValueMeasurementInput } from "@erp/core/contracts/fair-value-measurement";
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
import { businessKey, fieldCodes } from "./fair-value-measurement-form.ts";
import { FairValueMeasurementInputsCard } from "./fair-value-measurement-inputs.tsx";
import {
  type FairValueMeasurementText,
  fairValueMeasurementPageText,
} from "./fair-value-measurement-labels.ts";
import {
  FairValueMeasurementResult,
  FairValueMeasurementRules,
} from "./fair-value-measurement-result.tsx";
import {
  type FairValueMeasurementState,
  useFairValueMeasurement,
} from "./use-fair-value-measurement.ts";
import "./fair-value-measurement.css";

/**
 * FAMA-82 (D1321): FA-40's fair value measurement. A teaching calculator: calculated in the
 * browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function FairValueMeasurement({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = fairValueMeasurementPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page fvm">
          <PageHeader
            title={t("fvm.title")}
            description={t("fvm.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("fvm.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("fvm.teachingTitle")}>
            {t("fvm.teachingSummary")}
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
  state: FairValueMeasurementState,
  panel: PanelState,
  t: FairValueMeasurementText,
) {
  if (panel.pending) return t("fvm.pending");
  if (state.result) return undefined;
  if (state.rules) return t("fvm.outOfScope");
  return firstFieldReason(state, t, "fvm");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "fairValueMeasurement") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  const input = scope.input as unknown as FairValueMeasurementInput;
  return businessKey(panel.answered.company, input, fieldCodes(input));
}

type WorkspaceProps = { company: string; preferences: Preferences; t: FairValueMeasurementText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel.
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useFairValueMeasurement();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closed);
  const answered = answeredKey(panel);
  const stale =
    answered !== undefined && answered !== businessKey(company, state.form, state.codes);
  const blocked = blockedReason(state, panel, t);
  return (
    <>
      <FairValueMeasurementInputsCard state={state} language={language} t={t} />
      <section className="fvm-results" aria-labelledby="fvm-results">
        <div className="fvm-head">
          <h3 id="fvm-results">{t("fvm.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "fairValueMeasurement", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("fvm.explain")}
            ariaLabel={t("fvm.explain")}
            onPanel={setPanel}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="fvm-note">{blocked}</p>}
        <p className="fvm-note">{t("fvm.privacy")}</p>
        <div role="status" className="fvm-stale">
          {stale ? t("fvm.stale") : ""}
        </div>
        {state.rules && <FairValueMeasurementRules rules={state.rules} t={t} />}
        {state.result && (
          <FairValueMeasurementResult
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
