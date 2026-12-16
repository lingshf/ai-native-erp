import type { DividendPolicyInput } from "@erp/core/contracts/dividend-policy";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { useResetOnCompanyChange } from "../ui/use-reset-on-company-change.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { businessKey } from "./dividend-policy-form.ts";
import { DividendPolicyInputsCard } from "./dividend-policy-inputs.tsx";
import { type DividendPolicyText, dividendPolicyPageText } from "./dividend-policy-labels.ts";
import { DividendPolicyResult } from "./dividend-policy-result.tsx";
import { type DividendPolicyState, useDividendPolicy } from "./use-dividend-policy.ts";
import "./dividend-policy.css";

/**
 * FAMA-68 (D1265): MA-28's residual dividend policy against a fixed payout ratio. A teaching
 * calculator: calculated in the browser as the inputs are typed; nothing is read from or written
 * to the books.
 */
export default function DividendPolicy({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = dividendPolicyPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page dvp">
          <PageHeader
            title={t("dvp.title")}
            description={t("dvp.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("dvp.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("dvp.teachingTitle")}>
            {t("dvp.teachingSummary")}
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
  state: DividendPolicyState,
  panel: PanelState,
  opened: boolean,
  t: DividendPolicyText,
) {
  if (panel.pending) return t("dvp.pending");
  if (state.result || opened) return undefined;
  return t(state.issues.size > 0 ? "dvp.fixFields" : "dvp.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "dividendPolicy") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  return businessKey(panel.answered.company, scope.input as unknown as DividendPolicyInput);
}

type WorkspaceProps = { company: string; preferences: Preferences; t: DividendPolicyText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel. Esc and the panel's own collapse reach the page through `onPanel` only, so
 * `opened` follows its closing report (S59 rule 20, row i).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useDividendPolicy();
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
      <DividendPolicyInputsCard state={state} language={language} t={t} />
      <section className="dvp-results" aria-labelledby="dvp-results">
        <div className="dvp-head">
          <h3 id="dvp-results">{t("dvp.title")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "dividendPolicy", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("dvp.explain")}
            ariaLabel={t("dvp.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="dvp-note">{blocked}</p>}
        <p className="dvp-note">{t("dvp.privacy")}</p>
        <div role="status" className="dvp-stale">
          {stale ? t("dvp.stale") : ""}
        </div>
        {state.result && (
          <DividendPolicyResult
            result={state.result}
            payoutRatio={state.form.payoutRatio}
            language={language}
            t={t}
          />
        )}
      </section>
    </>
  );
}
