import type { SaleLeasebackInput } from "@erp/core/contracts/sale-leaseback";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
import { closedPanel } from "../ai-interpret/closed-panel.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { useResetOnCompanyChange } from "../ui/use-reset-on-company-change.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { firstFieldReason } from "../management/calculator-page.ts";
import { businessKey, fieldCodes } from "./sale-leaseback-form.ts";
import { SaleLeasebackInputsCard } from "./sale-leaseback-inputs.tsx";
import { type SaleLeasebackText, saleLeasebackPageText } from "./sale-leaseback-labels.ts";
import { SaleLeasebackResult, SaleLeasebackRules } from "./sale-leaseback-result.tsx";
import { type SaleLeasebackState, useSaleLeaseback } from "./use-sale-leaseback.ts";
import { thisMonth } from "../ui/this-month.ts";
import "./sale-leaseback.css";

/**
 * FAMA-88 (D1336): FA-43's sale and leaseback for the seller-lessee. A teaching calculator:
 * calculated in the browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function SaleLeaseback({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = saleLeasebackPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page slb">
          <PageHeader
            title={t("slb.title")}
            description={t("slb.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("slb.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("slb.teachingTitle")}>
            {t("slb.teachingSummary")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

/**
 * Why ✦ cannot open now, or undefined (FAMA-42's rule): field problems block ✦, and the button
 * closes an open panel (D1273 ②); a pending answer comes first, so a waiting panel stays open.
 * A broken whole-set rule is out of scope; then the first field problem (D1280 ②).
 */
function blockedReason(state: SaleLeasebackState, panel: PanelState, t: SaleLeasebackText) {
  if (panel.pending) return t("slb.pending");
  if (state.result) return undefined;
  if (state.rules) return t("slb.outOfScope");
  return firstFieldReason(state, t, "slb");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "saleLeaseback") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  const input = scope.input as unknown as SaleLeasebackInput;
  return businessKey(panel.answered.company, input, fieldCodes(input));
}

type WorkspaceProps = { company: string; preferences: Preferences; t: SaleLeasebackText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel.
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useSaleLeaseback();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closedPanel);
  const answered = answeredKey(panel);
  const stale =
    answered !== undefined && answered !== businessKey(company, state.form, state.codes);
  const blocked = blockedReason(state, panel, t);
  return (
    <>
      <SaleLeasebackInputsCard state={state} language={language} t={t} />
      <section className="slb-results" aria-labelledby="slb-results">
        <div className="slb-head">
          <h3 id="slb-results">{t("slb.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "saleLeaseback", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("slb.explain")}
            ariaLabel={t("slb.explain")}
            onPanel={setPanel}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="slb-note">{blocked}</p>}
        <p className="slb-note">{t("slb.privacy")}</p>
        <div role="status" className="slb-stale">
          {stale ? t("slb.stale") : ""}
        </div>
        {state.rules && <SaleLeasebackRules rules={state.rules} t={t} />}
        {state.result && (
          <SaleLeasebackResult result={state.result} input={state.form} language={language} t={t} />
        )}
      </section>
    </>
  );
}
