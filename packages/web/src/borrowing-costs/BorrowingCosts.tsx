import type { BorrowingCostsInput } from "@erp/core/contracts/borrowing-costs";
import { useState } from "react";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as Provisions: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { BorrowingCostsInputsCard } from "./borrowing-costs-inputs.tsx";
import { type BorrowingCostsText, borrowingCostsText } from "./borrowing-costs-labels.ts";
import { BorrowingCostsResult } from "./borrowing-costs-result.tsx";
import { type BorrowingCostsState, businessKey, useBorrowingCosts } from "./use-borrowing-costs.ts";
import "./borrowing-costs.css";

/**
 * FAMA-50 (D1149): FA-25's borrowing costs capitalisation over one year: the capitalised months
 * after an abnormal interruption of over three months, the specific borrowing's interest less
 * idle income, and the general borrowings' amount at the capitalisation rate, capped at their
 * interest. A teaching calculator: calculated in the browser as the inputs are typed; nothing is
 * read from or written to the books.
 */
export default function BorrowingCosts({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = borrowingCostsText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page bc">
          <PageHeader title={t("bc.title")} description={t("bc.description")} context={selector} />
          <MessageBar tone="info">{t("bc.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("bc.teachingTitle")}>
            {t("bc.teachingSummary")}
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
 * Why ✦ cannot open now, or undefined (FAMA-42's rule): field problems block only a closed ✦,
 * so an open one can still be collapsed; a pending answer blocks it either way.
 */
function blockedReason(
  state: BorrowingCostsState,
  panel: PanelState,
  opened: boolean,
  t: BorrowingCostsText,
) {
  if (panel.pending) return t("bc.pending");
  if (state.result || opened) return undefined;
  return t(state.issues.size > 0 ? "bc.fixFields" : "bc.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "borrowingCosts") return undefined;
  // The panel captured this page's own target, so the input has the core's shape.
  return businessKey(panel.answered.company, scope.input as unknown as BorrowingCostsInput);
}

/** A value that belongs to one company: another company's reads as the initial one. */
function usePerCompany<T>(company: string, initial: T) {
  const [held, setHeld] = useState({ company, value: initial });
  const value = held.company === company ? held.value : initial;
  return [value, (next: T) => setHeld({ company, value: next })] as const;
}

type WorkspaceProps = { company: string; preferences: Preferences; t: BorrowingCostsText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside
 * "Borrowing costs capitalisation": a changed input keeps the panel and marks its answer stale;
 * another company starts with no panel. Esc and the panel's own collapse reach the page through
 * `onPanel` only, so `opened` follows its closing report (S59 rule 20, row i).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useBorrowingCosts();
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
      <BorrowingCostsInputsCard state={state} language={language} t={t} />
      <section className="bc-results" aria-labelledby="bc-results">
        <div className="bc-head">
          <h3 id="bc-results">{t("bc.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "borrowingCosts", input: { ...state.input } },
            }}
            teaching={teaching}
            language={language}
            label={t("bc.explain")}
            ariaLabel={t("bc.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="bc-note">{blocked}</p>}
        <p className="bc-note">{t("bc.privacy")}</p>
        <div role="status" className="bc-stale">
          {stale ? t("bc.stale") : ""}
        </div>
        {state.result && <BorrowingCostsResult result={state.result} language={language} t={t} />}
      </section>
    </>
  );
}
