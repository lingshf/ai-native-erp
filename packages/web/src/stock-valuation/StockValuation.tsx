import type { StockValuationInput } from "@erp/core/contracts/stock-valuation";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { useResetOnCompanyChange } from "../ui/use-reset-on-company-change.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { businessKey, fieldCodes } from "./stock-valuation-form.ts";
import { StockValuationInputsCard } from "./stock-valuation-inputs.tsx";
import { type StockValuationText, stockValuationPageText } from "./stock-valuation-labels.ts";
import { StockValuationResult, StockValuationRules } from "./stock-valuation-result.tsx";
import { type StockValuationState, useStockValuation } from "./use-stock-valuation.ts";
import "./stock-valuation.css";

/**
 * FAMA-72 (D1290): MA-31's stock valuation. A teaching calculator: calculated in the browser as
 * the inputs are typed; nothing is read from or written to the books.
 */
export default function StockValuation({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = stockValuationPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page sv">
          <PageHeader title={t("sv.title")} description={t("sv.description")} context={selector} />
          <MessageBar tone="info">{t("sv.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("sv.teachingTitle")}>
            {t("sv.teachingSummary")}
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
 * A broken whole-set rule is out of scope, as in MA-29; then the first field problem.
 */
function blockedReason(state: StockValuationState, panel: PanelState, t: StockValuationText) {
  if (panel.pending) return t("sv.pending");
  if (state.result) return undefined;
  if (state.rules) return t("sv.outOfScope");
  return firstFieldReason(state, t);
}

/**
 * D1280 ②: name the first marked field in Tab order, else the first empty one. With no result the
 * core always reports a field, so `codes` is never empty here. The fourth copy, after the
 * policy-change, FX-translation and bond pages; Backlog 24 extracts it.
 */
function firstFieldReason({ codes, issues }: StockValuationState, t: StockValuationText) {
  const [marked] = issues.keys();
  if (marked) return t("sv.fixField", { field: t(`sv.${marked}`) });
  const [missing] = codes.keys();
  return t("sv.missingField", { field: t(`sv.${missing}`) });
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "stockValuation") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  const input = scope.input as unknown as StockValuationInput;
  return businessKey(panel.answered.company, input, fieldCodes(input));
}

type WorkspaceProps = { company: string; preferences: Preferences; t: StockValuationText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel.
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useStockValuation();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closed);
  const answered = answeredKey(panel);
  const stale =
    answered !== undefined && answered !== businessKey(company, state.form, state.codes);
  const blocked = blockedReason(state, panel, t);
  return (
    <>
      <StockValuationInputsCard state={state} language={language} t={t} />
      <section className="sv-results" aria-labelledby="sv-results">
        <div className="sv-head">
          <h3 id="sv-results">{t("sv.title")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "stockValuation", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("sv.explain")}
            ariaLabel={t("sv.explain")}
            onPanel={setPanel}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="sv-note">{blocked}</p>}
        <p className="sv-note">{t("sv.privacy")}</p>
        <div role="status" className="sv-stale">
          {stale ? t("sv.stale") : ""}
        </div>
        {state.rules && <StockValuationRules rules={state.rules} t={t} />}
        {state.result && (
          <StockValuationResult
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
