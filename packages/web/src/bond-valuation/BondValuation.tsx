import type { BondValuationInput } from "@erp/core/contracts/bond-valuation";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { useResetOnCompanyChange } from "../ui/use-reset-on-company-change.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { businessKey, fieldCodes } from "./bond-valuation-form.ts";
import { BondValuationInputsCard } from "./bond-valuation-inputs.tsx";
import { type BondValuationText, bondValuationPageText } from "./bond-valuation-labels.ts";
import { BondValuationResult } from "./bond-valuation-result.tsx";
import { type BondValuationState, useBondValuation } from "./use-bond-valuation.ts";
import "./bond-valuation.css";

/**
 * FAMA-71 (D1285): MA-30's bond valuation. A teaching calculator: calculated in the browser as
 * the inputs are typed; nothing is read from or written to the books.
 */
export default function BondValuation({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = bondValuationPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page bv">
          <PageHeader title={t("bv.title")} description={t("bv.description")} context={selector} />
          <MessageBar tone="info">{t("bv.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("bv.teachingTitle")}>
            {t("bv.teachingSummary")}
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
 * There is no whole-set rule, so no out-of-scope reason.
 */
function blockedReason(state: BondValuationState, panel: PanelState, t: BondValuationText) {
  if (panel.pending) return t("bv.pending");
  if (state.result) return undefined;
  return firstFieldReason(state, t);
}

/**
 * D1280 ②: name the first marked field in Tab order, else the first empty one. With no result the
 * core always reports a field, so `codes` is never empty here.
 */
function firstFieldReason({ codes, issues }: BondValuationState, t: BondValuationText) {
  const [marked] = issues.keys();
  if (marked) return t("bv.fixField", { field: t(`bv.${marked}`) });
  const [missing] = codes.keys();
  return t("bv.missingField", { field: t(`bv.${missing}`) });
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "bondValuation") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  const input = scope.input as unknown as BondValuationInput;
  return businessKey(panel.answered.company, input, fieldCodes(input));
}

type WorkspaceProps = { company: string; preferences: Preferences; t: BondValuationText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel.
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useBondValuation();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closed);
  const answered = answeredKey(panel);
  const stale =
    answered !== undefined && answered !== businessKey(company, state.form, state.codes);
  const blocked = blockedReason(state, panel, t);
  return (
    <>
      <BondValuationInputsCard state={state} language={language} t={t} />
      <section className="bv-results" aria-labelledby="bv-results">
        <div className="bv-head">
          <h3 id="bv-results">{t("bv.title")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "bondValuation", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("bv.explain")}
            ariaLabel={t("bv.explain")}
            onPanel={setPanel}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="bv-note">{blocked}</p>}
        <p className="bv-note">{t("bv.privacy")}</p>
        <div role="status" className="bv-stale">
          {stale ? t("bv.stale") : ""}
        </div>
        {state.result && (
          <BondValuationResult result={state.result} input={state.form} language={language} t={t} />
        )}
      </section>
    </>
  );
}
