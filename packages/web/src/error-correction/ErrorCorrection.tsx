import type { ErrorCorrectionInput } from "@erp/core/contracts/error-correction";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { useResetOnCompanyChange } from "../ui/use-reset-on-company-change.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { businessKey } from "./error-correction-form.ts";
import { ErrorCorrectionInputsCard } from "./error-correction-inputs.tsx";
import { type ErrorCorrectionText, errorCorrectionPageText } from "./error-correction-labels.ts";
import { ErrorCorrectionResult } from "./error-correction-result.tsx";
import { type ErrorCorrectionState, useErrorCorrection } from "./use-error-correction.ts";
import "./error-correction.css";

/**
 * FAMA-67 (D1263): FA-35's correction of a prior-period expense error (CAS 28). A teaching
 * calculator: calculated in the browser as the inputs are typed; nothing is read from or written
 * to the books.
 */
export default function ErrorCorrection({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = errorCorrectionPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page erc">
          <PageHeader
            title={t("erc.title")}
            description={t("erc.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("erc.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("erc.teachingTitle")}>
            {t("erc.teachingSummary")}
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
 * Why ✦ cannot open now, or undefined (FAMA-42's rule): field problems block only a closed ✦, so
 * an open one can still be collapsed (row i); a pending answer blocks it either way. There is no
 * whole-set rule, so no out-of-scope reason.
 */
function blockedReason(
  state: ErrorCorrectionState,
  panel: PanelState,
  opened: boolean,
  t: ErrorCorrectionText,
) {
  if (panel.pending) return t("erc.pending");
  if (state.result || opened) return undefined;
  return t(state.issues.size > 0 ? "erc.fixFields" : "erc.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "errorCorrection") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  return businessKey(panel.answered.company, scope.input as unknown as ErrorCorrectionInput);
}

type WorkspaceProps = { company: string; preferences: Preferences; t: ErrorCorrectionText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel. Esc and the panel's own collapse reach the page through `onPanel` only, so
 * `opened` follows its closing report (S59 rule 20, row i).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useErrorCorrection();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closed);
  const [opened, setOpened] = useResetOnCompanyChange(company, false);
  const answered = answeredKey(panel);
  const stale = answered !== undefined && answered !== businessKey(company, state.form);
  const blocked = blockedReason(state, panel, opened, t);
  const reportPanel = (next: PanelState) => {
    setPanel(next);
    if (!next.open) setOpened(false);
  };
  return (
    <>
      <ErrorCorrectionInputsCard state={state} language={language} t={t} />
      <section className="erc-results" aria-labelledby="erc-results">
        <div className="erc-head">
          <h3 id="erc-results">{t("erc.title")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "errorCorrection", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("erc.explain")}
            ariaLabel={t("erc.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="erc-note">{blocked}</p>}
        <p className="erc-note">{t("erc.privacy")}</p>
        <div role="status" className="erc-stale">
          {stale ? t("erc.stale") : ""}
        </div>
        {state.result && <ErrorCorrectionResult result={state.result} language={language} t={t} />}
      </section>
    </>
  );
}
