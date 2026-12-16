import type { FxStatementTranslationInput } from "@erp/core/contracts/fx-statement-translation";
import { useState } from "react";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { businessKey } from "./fx-statement-translation-form.ts";
import { FxStatementTranslationInputsCard } from "./fx-statement-translation-inputs.tsx";
import {
  type FxStatementTranslationText,
  fxStatementTranslationPageText,
} from "./fx-statement-translation-labels.ts";
import { FxStatementTranslationResult } from "./fx-statement-translation-result.tsx";
import {
  type FxStatementTranslationState,
  useFxStatementTranslation,
} from "./use-fx-statement-translation.ts";
import "./fx-statement-translation.css";

/**
 * FAMA-63 (D1251): FA-32's foreign-currency statement translation (CAS 19). A teaching
 * calculator: calculated in the browser as the inputs are typed; nothing is read from or written
 * to the books.
 */
export default function FxStatementTranslation({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = fxStatementTranslationPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page fst">
          <PageHeader
            title={t("fst.title")}
            description={t("fst.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("fst.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("fst.teachingTitle")}>
            {t("fst.teachingSummary")}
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
 * an open one can still be collapsed (row i); a pending answer blocks it either way.
 */
function blockedReason(
  state: FxStatementTranslationState,
  panel: PanelState,
  opened: boolean,
  t: FxStatementTranslationText,
) {
  if (panel.pending) return t("fst.pending");
  if (state.result || opened) return undefined;
  return t(state.issues.size > 0 ? "fst.fixFields" : "fst.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "fxStatementTranslation") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  return businessKey(panel.answered.company, scope.input as unknown as FxStatementTranslationInput);
}

/**
 * A value that starts over at `initial` on every company change, so going A → B → A never brings
 * back A's earlier value: the ✦ keyed by the company is new by then and has no panel.
 */
function useResetOnCompanyChange<T>(company: string, initial: T) {
  const [held, setHeld] = useState({ company, value: initial });
  if (held.company !== company) setHeld({ company, value: initial });
  const value = held.company === company ? held.value : initial;
  return [value, (next: T) => setHeld({ company, value: next })] as const;
}

type WorkspaceProps = { company: string; preferences: Preferences; t: FxStatementTranslationText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel. Esc and the panel's own collapse reach the page through `onPanel` only, so
 * `opened` follows its closing report (S59 rule 20, row i).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useFxStatementTranslation();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closed);
  const [opened, setOpened] = useResetOnCompanyChange(company, false);
  const answered = answeredKey(panel);
  const stale = answered !== undefined && answered !== businessKey(company, state.form);
  const blocked = blockedReason(state, panel, opened, t);
  const reportPanel = (next: PanelState) => {
    setPanel(next);
    if (!next.open) setOpened(false);
  };
  return (
    <>
      <FxStatementTranslationInputsCard state={state} language={language} t={t} />
      <section className="fst-results" aria-labelledby="fst-results">
        <div className="fst-head">
          <h3 id="fst-results">{t("fst.title")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "fxStatementTranslation", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("fst.explain")}
            ariaLabel={t("fst.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="fst-note">{blocked}</p>}
        <p className="fst-note">{t("fst.privacy")}</p>
        <div role="status" className="fst-stale">
          {stale ? t("fst.stale") : ""}
        </div>
        {state.result && (
          <FxStatementTranslationResult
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
