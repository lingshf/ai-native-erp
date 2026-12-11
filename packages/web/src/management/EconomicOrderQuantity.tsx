import { useState } from "react";
import type { EconomicOrderQuantityInput } from "@erp/core/contracts/economic-order-quantity";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as CashBudget: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "./company-page.tsx";
import { EconomicOrderQuantityInputsCard } from "./economic-order-quantity-inputs.tsx";
import { type EoqText, economicOrderQuantityText } from "./economic-order-quantity-labels.ts";
import { EconomicOrderQuantityResult } from "./economic-order-quantity-result.tsx";
import {
  businessKey,
  type EconomicOrderQuantityState,
  useEconomicOrderQuantity,
  wireInput,
} from "./use-economic-order-quantity.ts";
import "./economic-order-quantity.css";

/**
 * FAMA-49 (D1142): MA-20's economic order quantity and reorder point. A teaching calculator:
 * calculated in the browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function EconomicOrderQuantity({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = economicOrderQuantityText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page eoq">
          <PageHeader
            title={t("eoq.title")}
            description={t("eoq.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("eoq.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("eoq.teachingTitle")}>
            {t("eoq.teachingSummary")}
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
 * an open one can still be collapsed; a pending answer blocks it either way (S57 rule 12).
 */
function blockedReason(
  state: EconomicOrderQuantityState,
  panel: PanelState,
  opened: boolean,
  t: EoqText,
) {
  if (panel.pending) return t("eoq.pending");
  if (state.result || opened) return undefined;
  return t(state.issues.size > 0 ? "eoq.fixFields" : "eoq.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "economicOrderQuantity") return undefined;
  // The panel captured this page's own target, so the input has the core's shape.
  return businessKey(panel.answered.company, scope.input as unknown as EconomicOrderQuantityInput);
}

/** A value that belongs to one company: another company's reads as the initial one. */
function usePerCompany<T>(company: string, initial: T) {
  const [held, setHeld] = useState({ company, value: initial });
  const value = held.company === company ? held.value : initial;
  return [value, (next: T) => setHeld({ company, value: next })] as const;
}

type WorkspaceProps = { company: string; preferences: Preferences; t: EoqText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside
 * "Economic order quantity": a changed input keeps the panel and marks its answer stale; another
 * company starts with no panel. Esc and the panel's own collapse reach the page through `onPanel`
 * only, so `opened` follows its closing report (S59 rule 20, row i).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useEconomicOrderQuantity();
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
      <EconomicOrderQuantityInputsCard state={state} t={t} />
      <section className="eoq-results" aria-labelledby="eoq-results">
        <div className="eoq-head">
          <h3 id="eoq-results">{t("eoq.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "economicOrderQuantity", input: wireInput(state.input) },
            }}
            teaching={teaching}
            language={language}
            label={t("eoq.explain")}
            ariaLabel={t("eoq.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="eoq-note">{blocked}</p>}
        <p className="eoq-note">{t("eoq.privacy")}</p>
        <div role="status" className="eoq-stale">
          {stale ? t("eoq.stale") : ""}
        </div>
        <p className="eoq-note">{t("eoq.assumptions")}</p>
        {state.result && state.claims && (
          <EconomicOrderQuantityResult
            result={state.result}
            claims={state.claims}
            customQuantity={state.input.customQuantity}
            language={language}
            t={t}
          />
        )}
      </section>
    </>
  );
}
