import type { SubsequentEventsInput } from "@erp/core/contracts/subsequent-events";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { useResetOnCompanyChange } from "../ui/use-reset-on-company-change.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { businessKey } from "./subsequent-events-form.ts";
import { SubsequentEventsInputsCard } from "./subsequent-events-inputs.tsx";
import { type SubsequentEventsText, subsequentEventsPageText } from "./subsequent-events-labels.ts";
import { SubsequentEventsResult } from "./subsequent-events-result.tsx";
import { type SubsequentEventsState, useSubsequentEvents } from "./use-subsequent-events.ts";
import "./subsequent-events.css";

/**
 * FAMA-66 (D1261): FA-34's adjusting event after the reporting period (CAS 29). A teaching
 * calculator: calculated in the browser as the inputs are typed; nothing is read from or written
 * to the books.
 */
export default function SubsequentEvents({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = subsequentEventsPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page sev">
          <PageHeader
            title={t("sev.title")}
            description={t("sev.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("sev.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("sev.teachingTitle")}>
            {t("sev.teachingSummary")}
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
 * an open one can still be collapsed (row i); a pending answer blocks it either way. There is no
 * whole-set rule, so no out-of-scope reason.
 */
function blockedReason(
  state: SubsequentEventsState,
  panel: PanelState,
  opened: boolean,
  t: SubsequentEventsText,
) {
  if (panel.pending) return t("sev.pending");
  if (state.result || opened) return undefined;
  return t(state.issues.size > 0 ? "sev.fixFields" : "sev.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "subsequentEvents") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  return businessKey(panel.answered.company, scope.input as unknown as SubsequentEventsInput);
}

type WorkspaceProps = { company: string; preferences: Preferences; t: SubsequentEventsText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel. Esc and the panel's own collapse reach the page through `onPanel` only, so
 * `opened` follows its closing report (S59 rule 20, row i).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useSubsequentEvents();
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
      <SubsequentEventsInputsCard state={state} language={language} t={t} />
      <section className="sev-results" aria-labelledby="sev-results">
        <div className="sev-head">
          <h3 id="sev-results">{t("sev.title")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "subsequentEvents", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("sev.explain")}
            ariaLabel={t("sev.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="sev-note">{blocked}</p>}
        <p className="sev-note">{t("sev.privacy")}</p>
        <div role="status" className="sev-stale">
          {stale ? t("sev.stale") : ""}
        </div>
        {state.result && <SubsequentEventsResult result={state.result} language={language} t={t} />}
      </section>
    </>
  );
}
