import type { LessorLeaseInput } from "@erp/core/contracts/lessor-lease";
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
import { businessKey, fieldCodes } from "./lessor-lease-form.ts";
import { LessorLeaseInputsCard } from "./lessor-lease-inputs.tsx";
import { type LessorLeaseText, lessorLeasePageText } from "./lessor-lease-labels.ts";
import { LessorLeaseResult, LessorLeaseRules } from "./lessor-lease-result.tsx";
import { type LessorLeaseState, useLessorLease } from "./use-lessor-lease.ts";
import "./lessor-lease.css";

/**
 * FAMA-75 (D1309): FA-38's lessor lease. A teaching calculator: calculated in the browser as the
 * inputs are typed; nothing is read from or written to the books.
 */
export default function LessorLease({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = lessorLeasePageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page ll">
          <PageHeader title={t("ll.title")} description={t("ll.description")} context={selector} />
          <MessageBar tone="info">{t("ll.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("ll.teachingTitle")}>
            {t("ll.teachingSummary")}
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
 * A lease term longer than the useful life is out of scope, as in MA-32; then the first field
 * problem.
 */
function blockedReason(state: LessorLeaseState, panel: PanelState, t: LessorLeaseText) {
  if (panel.pending) return t("ll.pending");
  if (state.result) return undefined;
  if (state.rules) return t("ll.outOfScope");
  return firstFieldReason(state, t, "ll");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "lessorLease") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  const input = scope.input as unknown as LessorLeaseInput;
  return businessKey(panel.answered.company, input, fieldCodes(input));
}

type WorkspaceProps = { company: string; preferences: Preferences; t: LessorLeaseText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel.
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useLessorLease();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closed);
  const answered = answeredKey(panel);
  const stale =
    answered !== undefined && answered !== businessKey(company, state.form, state.codes);
  const blocked = blockedReason(state, panel, t);
  return (
    <>
      <LessorLeaseInputsCard state={state} language={language} t={t} />
      <section className="ll-results" aria-labelledby="ll-results">
        <div className="ll-head">
          <h3 id="ll-results">{t("ll.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "lessorLease", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("ll.explain")}
            ariaLabel={t("ll.explain")}
            onPanel={setPanel}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="ll-note">{blocked}</p>}
        <p className="ll-note">{t("ll.privacy")}</p>
        <div role="status" className="ll-stale">
          {stale ? t("ll.stale") : ""}
        </div>
        {state.rules && <LessorLeaseRules rules={state.rules} t={t} />}
        {state.result && (
          <LessorLeaseResult result={state.result} input={state.form} language={language} t={t} />
        )}
      </section>
    </>
  );
}
