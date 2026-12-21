import type { LeaseOrBuyInput } from "@erp/core/contracts/lease-or-buy";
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
import { businessKey, fieldCodes } from "./lease-or-buy-form.ts";
import { LeaseOrBuyInputsCard } from "./lease-or-buy-inputs.tsx";
import { type LeaseOrBuyText, leaseOrBuyPageText } from "./lease-or-buy-labels.ts";
import { LeaseOrBuyResult, LeaseOrBuyRules } from "./lease-or-buy-result.tsx";
import { type LeaseOrBuyState, useLeaseOrBuy } from "./use-lease-or-buy.ts";
import "./lease-or-buy.css";

/**
 * FAMA-77 (D1311): MA-34's lease-or-buy decision. A teaching calculator: calculated in the
 * browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function LeaseOrBuy({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = leaseOrBuyPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page lb">
          <PageHeader title={t("lb.title")} description={t("lb.description")} context={selector} />
          <MessageBar tone="info">{t("lb.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("lb.teachingTitle")}>
            {t("lb.teachingSummary")}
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
 * A lease term longer than the tax life is out of scope, as in FA-38; then the first field
 * problem.
 */
function blockedReason(state: LeaseOrBuyState, panel: PanelState, t: LeaseOrBuyText) {
  if (panel.pending) return t("lb.pending");
  if (state.result) return undefined;
  if (state.rules) return t("lb.outOfScope");
  return firstFieldReason(state, t, "lb");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "leaseOrBuy") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  const input = scope.input as unknown as LeaseOrBuyInput;
  return businessKey(panel.answered.company, input, fieldCodes(input));
}

type WorkspaceProps = { company: string; preferences: Preferences; t: LeaseOrBuyText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title (D1313): a changed input keeps the panel and marks its answer stale; another
 * company starts with no panel.
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useLeaseOrBuy();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closed);
  const answered = answeredKey(panel);
  const stale =
    answered !== undefined && answered !== businessKey(company, state.form, state.codes);
  const blocked = blockedReason(state, panel, t);
  return (
    <>
      <LeaseOrBuyInputsCard state={state} language={language} t={t} />
      <section className="lb-results" aria-labelledby="lb-results">
        <div className="lb-head">
          <h3 id="lb-results">{t("lb.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "leaseOrBuy", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("lb.explain")}
            ariaLabel={t("lb.explain")}
            onPanel={setPanel}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="lb-note">{blocked}</p>}
        <p className="lb-note">{t("lb.privacy")}</p>
        <div role="status" className="lb-stale">
          {stale ? t("lb.stale") : ""}
        </div>
        {state.rules && <LeaseOrBuyRules rules={state.rules} t={t} />}
        {state.result && (
          <LeaseOrBuyResult result={state.result} input={state.form} language={language} t={t} />
        )}
      </section>
    </>
  );
}
