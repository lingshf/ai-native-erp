import type { SalesMixInput } from "@erp/core/contracts/sales-mix";
import { useState } from "react";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { SalesMixInputsCard } from "./sales-mix-inputs.tsx";
import { type SalesMixText, salesMixText } from "./sales-mix-labels.ts";
import { SalesMixResult } from "./sales-mix-result.tsx";
import { businessKey, type SalesMixState, useSalesMix } from "./use-sales-mix.ts";
import "./sales-mix.css";

/**
 * FAMA-53 (D1174): MA-22's multi-product cost-volume-profit analysis: products sold in a fixed
 * mix form one mix unit whose contribution W gives the break-even mix units F / W, each product's
 * units and the revenue, and those for a target profit. A teaching calculator: calculated in the
 * browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function SalesMix({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = salesMixText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page sm">
          <PageHeader title={t("sm.title")} description={t("sm.description")} context={selector} />
          <MessageBar tone="info">{t("sm.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("sm.teachingTitle")}>
            {t("sm.teachingSummary")}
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
 * an open one can still be collapsed (row i); a pending answer blocks it either way. W ≤ 0 is a
 * result, so ✦ stays available.
 */
function blockedReason(state: SalesMixState, panel: PanelState, opened: boolean, t: SalesMixText) {
  if (panel.pending) return t("sm.pending");
  if (state.result || opened) return undefined;
  return t(state.issues.size > 0 ? "sm.fixFields" : "sm.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "salesMix") return undefined;
  // The panel captured this page's own target, so the input has the core's shape.
  return businessKey(panel.answered.company, scope.input as unknown as SalesMixInput);
}

/** A value that belongs to one company: another company's reads as the initial one. */
function usePerCompany<T>(company: string, initial: T) {
  const [held, setHeld] = useState({ company, value: initial });
  const value = held.company === company ? held.value : initial;
  return [value, (next: T) => setHeld({ company, value: next })] as const;
}

type WorkspaceProps = { company: string; preferences: Preferences; t: SalesMixText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside
 * "Sales mix break-even": a changed input keeps the panel and marks its answer stale; another
 * company starts with no panel. Esc and the panel's own collapse reach the page through
 * `onPanel` only, so `opened` follows its closing report (S59 rule 20, row i).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useSalesMix();
  const [panel, setPanel] = usePerCompany<PanelState>(company, closed);
  const [opened, setOpened] = usePerCompany(company, false);
  const answered = answeredKey(panel);
  const stale = answered !== undefined && answered !== businessKey(company, state.input);
  const blocked = blockedReason(state, panel, opened, t);
  const reportPanel = (next: PanelState) => {
    setPanel(next);
    if (!next.open) setOpened(false);
  };
  return (
    <>
      <SalesMixInputsCard state={state} language={language} t={t} />
      <section className="sm-results" aria-labelledby="sm-results">
        <div className="sm-head">
          <h3 id="sm-results">{t("sm.title")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "salesMix", input: { ...state.input } },
            }}
            teaching={teaching}
            language={language}
            label={t("sm.explain")}
            ariaLabel={t("sm.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="sm-note">{blocked}</p>}
        <p className="sm-note">{t("sm.privacy")}</p>
        <div role="status" className="sm-stale">
          {stale ? t("sm.stale") : ""}
        </div>
        {state.result && (
          <SalesMixResult result={state.result} input={state.input} language={language} t={t} />
        )}
      </section>
    </>
  );
}
