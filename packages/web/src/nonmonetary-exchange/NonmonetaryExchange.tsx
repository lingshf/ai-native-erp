import type { NonmonetaryExchangeInput } from "@erp/core/contracts/nonmonetary-exchange";
import { useState } from "react";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { businessKey } from "./nonmonetary-exchange-form.ts";
import { NonmonetaryExchangeInputsCard } from "./nonmonetary-exchange-inputs.tsx";
import {
  type NonmonetaryExchangeText,
  nonmonetaryExchangePageText,
} from "./nonmonetary-exchange-labels.ts";
import {
  NonmonetaryExchangeResult,
  NonmonetaryExchangeRules,
} from "./nonmonetary-exchange-result.tsx";
import {
  type NonmonetaryExchangeState,
  useNonmonetaryExchange,
} from "./use-nonmonetary-exchange.ts";
import "./nonmonetary-exchange.css";

/**
 * FAMA-62 (D1240): FA-31's non-monetary asset exchange (CAS 7). A teaching calculator: calculated
 * in the browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function NonmonetaryExchange({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = nonmonetaryExchangePageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page ne">
          <PageHeader title={t("ne.title")} description={t("ne.description")} context={selector} />
          <MessageBar tone="info">{t("ne.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("ne.teachingTitle")}>
            {t("ne.teachingSummary")}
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
 * Why ✦ cannot open now, or undefined (FAMA-42's rule): field problems and broken whole-set rules
 * block only a closed ✦, so an open one can still be collapsed (row i); a pending answer blocks
 * it either way.
 */
function blockedReason(
  state: NonmonetaryExchangeState,
  panel: PanelState,
  opened: boolean,
  t: NonmonetaryExchangeText,
) {
  if (panel.pending) return t("ne.pending");
  if (state.result || opened) return undefined;
  if (state.rules) return t("ne.outOfScope");
  return t(state.issues.size > 0 ? "ne.fixFields" : "ne.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "nonmonetaryExchange") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  return businessKey(panel.answered.company, scope.input as unknown as NonmonetaryExchangeInput);
}

/** A value that belongs to one company: another company's reads as the initial one. */
function usePerCompany<T>(company: string, initial: T) {
  const [held, setHeld] = useState({ company, value: initial });
  const value = held.company === company ? held.value : initial;
  return [value, (next: T) => setHeld({ company, value: next })] as const;
}

type WorkspaceProps = { company: string; preferences: Preferences; t: NonmonetaryExchangeText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input or choice keeps the panel and marks its answer stale; another
 * company starts with no panel. Esc and the panel's own collapse reach the page through `onPanel`
 * only, so `opened` follows its closing report (S59 rule 20, row i).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useNonmonetaryExchange();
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
      <NonmonetaryExchangeInputsCard state={state} language={language} t={t} />
      <section className="ne-results" aria-labelledby="ne-results">
        <div className="ne-head">
          <h3 id="ne-results">{t("ne.title")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "nonmonetaryExchange", input: { ...state.input } },
            }}
            teaching={teaching}
            language={language}
            label={t("ne.explain")}
            ariaLabel={t("ne.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="ne-note">{blocked}</p>}
        <p className="ne-note">{t("ne.privacy")}</p>
        <div role="status" className="ne-stale">
          {stale ? t("ne.stale") : ""}
        </div>
        {state.rules && <NonmonetaryExchangeRules rules={state.rules} t={t} />}
        {state.result && (
          <NonmonetaryExchangeResult result={state.result} language={language} t={t} />
        )}
      </section>
    </>
  );
}
