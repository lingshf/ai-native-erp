import { useState } from "react";
import type { JointProductsInput } from "@erp/core/contracts/joint-products";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as SupportAllocation: the preload lists match, which keeps the first screen
// within its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "./company-page.tsx";
import { JointProductsInputsCard } from "./joint-products-inputs.tsx";
import { type JointText, jointProductsText } from "./joint-products-labels.ts";
import { JointProductsResult } from "./joint-products-result.tsx";
import { businessKey, type JointProductsState, useJointProducts } from "./use-joint-products.ts";
import "./joint-products.css";

/** MA-18's product names, shown on the page only (never sent). */
const sampleNames = { zh: ["甲产品", "乙产品"], en: ["Product A", "Product B"] } as const;

/**
 * FAMA-44 (D1130): MA-18's joint cost allocation by physical units, sales value at split-off and
 * net realisable value, and the sell-or-process-further decision. A teaching calculator:
 * calculated in the browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function JointProducts({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = jointProductsText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page joint">
          <PageHeader
            title={t("joint.title")}
            description={t("joint.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("joint.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("joint.teachingTitle")}>
            {t("joint.teachingSummary")}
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
  state: JointProductsState,
  panel: PanelState,
  opened: boolean,
  t: JointText,
) {
  if (panel.pending) return t("joint.pending");
  if (state.result || opened) return undefined;
  return t(state.issues.size > 0 ? "joint.fixFields" : "joint.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "jointProducts") return undefined;
  // The panel captured this page's own target, so the input has the core's shape.
  return businessKey(panel.answered.company, scope.input as unknown as JointProductsInput);
}

/** A value that belongs to one company: another company's reads as the initial one. */
function usePerCompany<T>(company: string, initial: T) {
  const [held, setHeld] = useState({ company, value: initial });
  const value = held.company === company ? held.value : initial;
  return [value, (next: T) => setHeld({ company, value: next })] as const;
}

type WorkspaceProps = { company: string; preferences: Preferences; t: JointText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside "Three
 * methods compared": a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel. Esc and the panel's own collapse reach the page through `onPanel` only,
 * so `opened` follows its closing report (S59 rule 20, row i).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useJointProducts(sampleNames[language]);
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
      <JointProductsInputsCard state={state} language={language} t={t} />
      <section className="joint-results" aria-labelledby="joint-results">
        <div className="joint-head">
          <h3 id="joint-results">{t("joint.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "jointProducts", input: { ...state.input } },
            }}
            teaching={teaching}
            language={language}
            label={t("joint.explain")}
            ariaLabel={t("joint.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="joint-note">{blocked}</p>}
        <p className="joint-note">{t("joint.privacy")}</p>
        <div role="status" className="joint-stale">
          {stale ? t("joint.stale") : ""}
        </div>
        {state.result && (
          <JointProductsResult
            result={state.result}
            names={state.form.products.map((row) => row.name)}
            language={language}
            t={t}
          />
        )}
      </section>
    </>
  );
}
