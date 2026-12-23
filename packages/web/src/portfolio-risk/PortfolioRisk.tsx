import type { PortfolioRiskInput } from "@erp/core/contracts/portfolio-risk";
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
import { businessKey, fieldCodes } from "./portfolio-risk-form.ts";
import { PortfolioRiskInputsCard } from "./portfolio-risk-inputs.tsx";
import { type PortfolioRiskText, portfolioRiskPageText } from "./portfolio-risk-labels.ts";
import { PortfolioRiskResult } from "./portfolio-risk-result.tsx";
import { type PortfolioRiskState, usePortfolioRisk } from "./use-portfolio-risk.ts";
import "./portfolio-risk.css";

/**
 * FAMA-83 (D1322): MA-38's expected return and standard deviation of a two-security portfolio,
 * against the weighted average of the two standard deviations. A teaching calculator: calculated
 * in the browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function PortfolioRisk({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = portfolioRiskPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page ptf">
          <PageHeader
            title={t("ptf.title")}
            description={t("ptf.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("ptf.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("ptf.teachingTitle")}>
            {t("ptf.teachingSummary")}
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
 * There is no whole-set rule, so the first field problem is the only other reason.
 */
function blockedReason(state: PortfolioRiskState, panel: PanelState, t: PortfolioRiskText) {
  if (panel.pending) return t("ptf.pending");
  if (state.result) return undefined;
  return firstFieldReason(state, t, "ptf");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "portfolioRisk") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  const input = scope.input as unknown as PortfolioRiskInput;
  return businessKey(panel.answered.company, input, fieldCodes(input));
}

type WorkspaceProps = { company: string; preferences: Preferences; t: PortfolioRiskText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel.
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = usePortfolioRisk();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closed);
  const answered = answeredKey(panel);
  const stale =
    answered !== undefined && answered !== businessKey(company, state.form, state.codes);
  const blocked = blockedReason(state, panel, t);
  return (
    <>
      <PortfolioRiskInputsCard state={state} language={language} t={t} />
      <section className="ptf-results" aria-labelledby="ptf-results">
        <div className="ptf-head">
          <h3 id="ptf-results">{t("ptf.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "portfolioRisk", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("ptf.explain")}
            ariaLabel={t("ptf.explain")}
            onPanel={setPanel}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="ptf-note">{blocked}</p>}
        <p className="ptf-note">{t("ptf.privacy")}</p>
        <div role="status" className="ptf-stale">
          {stale ? t("ptf.stale") : ""}
        </div>
        {state.result && (
          <PortfolioRiskResult result={state.result} input={state.form} language={language} t={t} />
        )}
      </section>
    </>
  );
}
