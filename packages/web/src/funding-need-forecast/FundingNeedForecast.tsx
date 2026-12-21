import type { FundingNeedForecastInput } from "@erp/core/contracts/funding-need-forecast";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { useResetOnCompanyChange } from "../ui/use-reset-on-company-change.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { businessKey } from "./funding-need-forecast-form.ts";
import { FundingNeedForecastInputsCard } from "./funding-need-forecast-inputs.tsx";
import {
  type FundingNeedForecastText,
  fundingNeedForecastPageText,
} from "./funding-need-forecast-labels.ts";
import {
  FundingNeedForecastResult,
  FundingNeedForecastRules,
} from "./funding-need-forecast-result.tsx";
import {
  type FundingNeedForecastState,
  useFundingNeedForecast,
} from "./use-funding-need-forecast.ts";
import "./funding-need-forecast.css";

/**
 * FAMA-70 (D1278): MA-29's funding need forecast by the percentage of sales. A teaching
 * calculator: calculated in the browser as the inputs are typed; nothing is read from or written
 * to the books.
 */
export default function FundingNeedForecast({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = fundingNeedForecastPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page fnf">
          <PageHeader
            title={t("fnf.title")}
            description={t("fnf.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("fnf.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("fnf.teachingTitle")}>
            {t("fnf.teachingSummary")}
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
 * Why ✦ cannot open now, or undefined (FAMA-42's rule): a pending answer comes first, so a
 * waiting panel stays open; then the broken whole-set rule; then field problems or empty fields.
 * A blocked button closes an open panel (D1273 ②).
 */
function blockedReason(
  state: FundingNeedForecastState,
  panel: PanelState,
  t: FundingNeedForecastText,
) {
  if (panel.pending) return t("fnf.pending");
  if (state.result) return undefined;
  if (state.rules) return t("fnf.outOfScope");
  return t(state.issues.size > 0 ? "fnf.fixFields" : "fnf.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "fundingNeedForecast") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  return businessKey(panel.answered.company, scope.input as unknown as FundingNeedForecastInput);
}

type WorkspaceProps = { company: string; preferences: Preferences; t: FundingNeedForecastText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel.
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useFundingNeedForecast();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closed);
  const answered = answeredKey(panel);
  const stale = answered !== undefined && answered !== businessKey(company, state.form);
  const blocked = blockedReason(state, panel, t);
  return (
    <>
      <FundingNeedForecastInputsCard state={state} language={language} t={t} />
      <section className="fnf-results" aria-labelledby="fnf-results">
        <div className="fnf-head">
          <h3 id="fnf-results">{t("fnf.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "fundingNeedForecast", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("fnf.explain")}
            ariaLabel={t("fnf.explain")}
            onPanel={setPanel}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="fnf-note">{blocked}</p>}
        <p className="fnf-note">{t("fnf.privacy")}</p>
        <div role="status" className="fnf-stale">
          {stale ? t("fnf.stale") : ""}
        </div>
        {state.rules && <FundingNeedForecastRules rules={state.rules} t={t} />}
        {state.result && (
          <FundingNeedForecastResult
            result={state.result}
            financialAssets={state.form.financialAssets}
            language={language}
            t={t}
          />
        )}
      </section>
    </>
  );
}
