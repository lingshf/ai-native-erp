import {
  type InvestmentPropertyInput,
  investmentPropertyForm,
} from "@erp/core/contracts/investment-property";
import { useState } from "react";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { wireInput } from "./investment-property-form.ts";
import { InvestmentPropertyInputsCard } from "./investment-property-inputs.tsx";
import {
  type InvestmentPropertyText,
  investmentPropertyText,
} from "./investment-property-labels.ts";
import { InvestmentPropertyResult } from "./investment-property-result.tsx";
import {
  businessKey,
  type InvestmentPropertyState,
  useInvestmentProperty,
} from "./use-investment-property.ts";
import "./investment-property.css";

/**
 * FAMA-54 (D1183): FA-27's investment property, the cost model and the fair value model year by
 * year. A teaching calculator: calculated in the browser as the inputs are typed; nothing is read
 * from or written to the books.
 */
export default function InvestmentProperty({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = investmentPropertyText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page ip">
          <PageHeader title={t("ip.title")} description={t("ip.description")} context={selector} />
          <MessageBar tone="info">{t("ip.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("ip.teachingTitle")}>
            {t("ip.teachingSummary")}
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
 * Why ✦ cannot open now, or undefined (FAMA-42's rule): field problems (`years_exceed_life` too) block
 * only a closed ✦, so an open one can still be collapsed (row i); a pending answer blocks it
 * either way.
 */
function blockedReason(
  state: InvestmentPropertyState,
  panel: PanelState,
  opened: boolean,
  t: InvestmentPropertyText,
) {
  if (panel.pending) return t("ip.pending");
  if (state.result || opened) return undefined;
  return t(state.issues.size > 0 ? "ip.fixFields" : "ip.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "investmentProperty") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  const input = scope.input as unknown as InvestmentPropertyInput;
  return businessKey(panel.answered.company, investmentPropertyForm(input));
}

/** A value that belongs to one company: another company's reads as the initial one. */
function usePerCompany<T>(company: string, initial: T) {
  const [held, setHeld] = useState({ company, value: initial });
  const value = held.company === company ? held.value : initial;
  return [value, (next: T) => setHeld({ company, value: next })] as const;
}

type WorkspaceProps = { company: string; preferences: Preferences; t: InvestmentPropertyText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside
 * "Investment property": a changed input keeps the panel and marks its answer stale; another
 * company starts with no panel. Esc and the panel's own collapse reach the page through `onPanel`
 * only, so `opened` follows its closing report (S59 rule 20, row i).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useInvestmentProperty();
  const [panel, setPanel] = usePerCompany<PanelState>(company, closed);
  const [opened, setOpened] = usePerCompany(company, false);
  const answered = answeredKey(panel);
  const stale = answered !== undefined && answered !== businessKey(company, state.form);
  const blocked = blockedReason(state, panel, opened, t);
  const reportPanel = (next: PanelState) => {
    setPanel(next);
    if (!next.open) setOpened(false);
  };
  return (
    <>
      <InvestmentPropertyInputsCard state={state} language={language} t={t} />
      <section className="ip-results" aria-labelledby="ip-results">
        <div className="ip-head">
          <h3 id="ip-results">{t("ip.title")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: {
                kind: "investmentProperty",
                input: { ...wireInput(state.form) },
              },
            }}
            teaching={teaching}
            language={language}
            label={t("ip.explain")}
            ariaLabel={t("ip.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="ip-note">{blocked}</p>}
        <p className="ip-note">{t("ip.privacy")}</p>
        <div role="status" className="ip-stale">
          {stale ? t("ip.stale") : ""}
        </div>
        {state.result && (
          <InvestmentPropertyResult result={state.result} language={language} t={t} />
        )}
      </section>
    </>
  );
}
