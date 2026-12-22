import type { ShortTermFinancingInput } from "@erp/core/contracts/short-term-financing";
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
import { businessKey, fieldCodes } from "./short-term-financing-form.ts";
import { ShortTermFinancingInputsCard } from "./short-term-financing-inputs.tsx";
import {
  type ShortTermFinancingText,
  shortTermFinancingPageText,
} from "./short-term-financing-labels.ts";
import {
  ShortTermFinancingResult,
  ShortTermFinancingRules,
} from "./short-term-financing-result.tsx";
import { type ShortTermFinancingState, useShortTermFinancing } from "./use-short-term-financing.ts";
import "./short-term-financing.css";

/**
 * FAMA-81 (D1319): MA-37's cost of forgoing a cash discount against the effective rate of a
 * short-term loan. A teaching calculator: calculated in the browser as the inputs are typed;
 * nothing is read from or written to the books.
 */
export default function ShortTermFinancing({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = shortTermFinancingPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page stf">
          <PageHeader
            title={t("stf.title")}
            description={t("stf.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("stf.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("stf.teachingTitle")}>
            {t("stf.teachingSummary")}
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
 * A credit period not after the discount period is out of scope; then the first field problem.
 */
function blockedReason(
  state: ShortTermFinancingState,
  panel: PanelState,
  t: ShortTermFinancingText,
) {
  if (panel.pending) return t("stf.pending");
  if (state.result) return undefined;
  if (state.rules) return t("stf.outOfScope");
  return firstFieldReason(state, t, "stf");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "shortTermFinancing") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  const input = scope.input as unknown as ShortTermFinancingInput;
  return businessKey(panel.answered.company, input, fieldCodes(input));
}

type WorkspaceProps = { company: string; preferences: Preferences; t: ShortTermFinancingText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel.
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useShortTermFinancing();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closed);
  const answered = answeredKey(panel);
  const stale =
    answered !== undefined && answered !== businessKey(company, state.form, state.codes);
  const blocked = blockedReason(state, panel, t);
  return (
    <>
      <ShortTermFinancingInputsCard state={state} language={language} t={t} />
      <section className="stf-results" aria-labelledby="stf-results">
        <div className="stf-head">
          <h3 id="stf-results">{t("stf.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "shortTermFinancing", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("stf.explain")}
            ariaLabel={t("stf.explain")}
            onPanel={setPanel}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="stf-note">{blocked}</p>}
        <p className="stf-note">{t("stf.privacy")}</p>
        <div role="status" className="stf-stale">
          {stale ? t("stf.stale") : ""}
        </div>
        {state.rules && <ShortTermFinancingRules rules={state.rules} t={t} />}
        {state.result && (
          <ShortTermFinancingResult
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
