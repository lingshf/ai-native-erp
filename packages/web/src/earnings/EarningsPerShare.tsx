import { useState } from "react";
import type { EarningsPerShareInput } from "@erp/core/contracts/earnings-per-share";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as SupportAllocation: the preload lists match, which keeps the first screen
// within its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { EarningsPerShareInputsCard } from "./earnings-per-share-inputs.tsx";
import { earningsPerShareText, type EpsText } from "./earnings-per-share-labels.ts";
import { EarningsPerShareResult } from "./earnings-per-share-result.tsx";
import {
  businessKey,
  type EarningsPerShareState,
  useEarningsPerShare,
} from "./use-earnings-per-share.ts";
import "./earnings-per-share.css";

/**
 * FAMA-46 (D1135): FA-23's basic and diluted earnings per share, with each potential share tried
 * in order from the most dilutive. A teaching calculator:
 * calculated in the browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function EarningsPerShare({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = earningsPerShareText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page eps">
          <PageHeader
            title={t("eps.title")}
            description={t("eps.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("eps.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("eps.teachingTitle")}>
            {t("eps.teachingSummary")}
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
  state: EarningsPerShareState,
  panel: PanelState,
  opened: boolean,
  t: EpsText,
) {
  if (panel.pending) return t("eps.pending");
  if (state.result || opened) return undefined;
  return t(state.issues.size > 0 ? "eps.fixFields" : "eps.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "earningsPerShare") return undefined;
  // The panel captured this page's own target, so the input has the core's shape.
  return businessKey(panel.answered.company, scope.input as unknown as EarningsPerShareInput);
}

/** A value that belongs to one company: another company's reads as the initial one. */
function usePerCompany<T>(company: string, initial: T) {
  const [held, setHeld] = useState({ company, value: initial });
  const value = held.company === company ? held.value : initial;
  return [value, (next: T) => setHeld({ company, value: next })] as const;
}

type WorkspaceProps = { company: string; preferences: Preferences; t: EpsText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside
 * "Results": a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel. Esc and the panel's own collapse reach the page through `onPanel` only,
 * so `opened` follows its closing report (S59 rule 20, row i).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useEarningsPerShare();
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
      <EarningsPerShareInputsCard state={state} language={language} t={t} />
      <section className="eps-results" aria-labelledby="eps-results">
        <div className="eps-head">
          <h3 id="eps-results">{t("eps.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "earningsPerShare", input: { ...state.input } },
            }}
            teaching={teaching}
            language={language}
            label={t("eps.explain")}
            ariaLabel={t("eps.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="eps-note">{blocked}</p>}
        <p className="eps-note">{t("eps.privacy")}</p>
        <div role="status" className="eps-stale">
          {stale ? t("eps.stale") : ""}
        </div>
        {state.result && (
          <EarningsPerShareResult
            input={state.input}
            result={state.result}
            language={language}
            t={t}
          />
        )}
      </section>
    </>
  );
}
