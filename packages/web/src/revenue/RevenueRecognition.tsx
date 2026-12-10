import { useState } from "react";
import type { RevenueRecognitionInput } from "@erp/core/contracts/revenue-recognition";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as VariableCosting: the preload lists match, which keeps the first screen
// within its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { RevenueRecognitionInputsCard } from "./revenue-recognition-inputs.tsx";
import { type RevenueText, revenueRecognitionText } from "./revenue-recognition-labels.ts";
import { RevenueRecognitionResult } from "./revenue-recognition-result.tsx";
import {
  businessKey,
  type RevenueRecognitionState,
  useRevenueRecognition,
} from "./use-revenue-recognition.ts";
import "./revenue-recognition.css";

/** FA-21's obligation names, shown on the page only (never sent). */
const sampleNames = {
  zh: ["设备", "安装", "维护"],
  en: ["Equipment", "Installation", "Maintenance"],
} as const;

/**
 * FAMA-41 (D1103): FA-21's five steps of revenue recognition for one contract. A teaching
 * calculator: calculated in the browser as the inputs are typed; nothing is read from or written
 * to the books.
 */
export default function RevenueRecognition({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = revenueRecognitionText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page revenue">
          <PageHeader
            title={t("revenue.title")}
            description={t("revenue.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("revenue.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("revenue.teachingTitle")}>
            {t("revenue.teachingSummary")}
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
 * Why ✦ cannot open now, or undefined. Field problems block only a closed panel, so an open one
 * can still be collapsed with ✦; a pending answer blocks it either way (S57 rule 12).
 */
function blockedReason(state: RevenueRecognitionState, panel: PanelState, t: RevenueText) {
  if (panel.pending) return t("revenue.pending");
  if (state.result || panel.open) return undefined;
  return t(state.issues.size > 0 ? "revenue.fixFields" : "revenue.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "revenueRecognition") return undefined;
  // The panel captured this page's own target, so the input has the core's shape.
  return businessKey(panel.answered.company, scope.input as unknown as RevenueRecognitionInput);
}

type WorkspaceProps = { company: string; preferences: Preferences; t: RevenueText };

/**
 * D933 ② precedent: no Calculate button — the result follows the inputs. One ✦ keyed by the
 * company: a changed input keeps the panel and marks its answer stale (task async table).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useRevenueRecognition(sampleNames[language]);
  const [panel, setPanel] = useState<PanelState>(closed);
  const answered = answeredKey(panel);
  const stale = answered !== undefined && answered !== businessKey(company, state.input);
  const blocked = blockedReason(state, panel, t);
  return (
    <>
      <RevenueRecognitionInputsCard state={state} language={language} t={t} />
      <section className="revenue-results" aria-labelledby="revenue-results">
        <div className="revenue-head">
          <h3 id="revenue-results">{t("revenue.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "revenueRecognition", input: { ...state.input } },
            }}
            teaching={teaching}
            language={language}
            label={t("revenue.explain")}
            onPanel={setPanel}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="revenue-note">{blocked}</p>}
        <p className="revenue-note">{t("revenue.privacy")}</p>
        <div role="status" className="revenue-stale">
          {stale ? t("revenue.stale") : ""}
        </div>
        {state.result && (
          <RevenueRecognitionResult
            result={state.result}
            names={state.form.obligations.map((row) => row.name)}
            language={language}
            t={t}
          />
        )}
      </section>
    </>
  );
}
