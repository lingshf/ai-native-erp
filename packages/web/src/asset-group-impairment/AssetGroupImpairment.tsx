import {
  type AssetGroupImpairmentInput,
  assetGroupImpairmentForm,
} from "@erp/core/contracts/asset-group-impairment";
import { useState } from "react";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { wireInput } from "./asset-group-impairment-form.ts";
import { AssetGroupImpairmentInputsCard } from "./asset-group-impairment-inputs.tsx";
import {
  type AssetGroupImpairmentText,
  assetGroupImpairmentText,
} from "./asset-group-impairment-labels.ts";
import { AssetGroupImpairmentResult } from "./asset-group-impairment-result.tsx";
import {
  type AssetGroupImpairmentState,
  businessKey,
  useAssetGroupImpairment,
} from "./use-asset-group-impairment.ts";
import "./asset-group-impairment.css";

/**
 * FAMA-55 (D1192): FA-28's asset group impairment with goodwill (China's ASBE 8). A teaching
 * calculator: calculated in the browser as the inputs are typed; nothing is read from or written
 * to the books.
 */
export default function AssetGroupImpairment({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = assetGroupImpairmentText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page agi">
          <PageHeader
            title={t("agi.title")}
            description={t("agi.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("agi.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("agi.teachingTitle")}>
            {t("agi.teachingSummary")}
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
  state: AssetGroupImpairmentState,
  panel: PanelState,
  opened: boolean,
  t: AssetGroupImpairmentText,
) {
  if (panel.pending) return t("agi.pending");
  if (state.result || opened) return undefined;
  return t(state.issues.size > 0 ? "agi.fixFields" : "agi.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "assetGroupImpairment") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  const input = scope.input as unknown as AssetGroupImpairmentInput;
  return businessKey(panel.answered.company, assetGroupImpairmentForm(input));
}

/** A value that belongs to one company: another company's reads as the initial one. */
function usePerCompany<T>(company: string, initial: T) {
  const [held, setHeld] = useState({ company, value: initial });
  const value = held.company === company ? held.value : initial;
  return [value, (next: T) => setHeld({ company, value: next })] as const;
}

type WorkspaceProps = { company: string; preferences: Preferences; t: AssetGroupImpairmentText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside "Asset
 * group impairment": a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel. Esc and the panel's own collapse reach the page through `onPanel` only, so
 * `opened` follows its closing report (S59 rule 20, row i).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useAssetGroupImpairment();
  const [panel, setPanel] = usePerCompany<PanelState>(company, closed);
  const [opened, setOpened] = usePerCompany(company, false);
  const answered = answeredKey(panel);
  const stale = answered !== undefined && answered !== businessKey(company, state.form);
  const blocked = blockedReason(state, panel, opened, t);
  const input = wireInput(state.form);
  const reportPanel = (next: PanelState) => {
    setPanel(next);
    if (!next.open) setOpened(false);
  };
  return (
    <>
      <AssetGroupImpairmentInputsCard state={state} language={language} t={t} />
      <section className="agi-results" aria-labelledby="agi-results">
        <div className="agi-head">
          <h3 id="agi-results">{t("agi.title")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "assetGroupImpairment", input: { ...input } },
            }}
            teaching={teaching}
            language={language}
            label={t("agi.explain")}
            ariaLabel={t("agi.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="agi-note">{blocked}</p>}
        <p className="agi-note">{t("agi.privacy")}</p>
        <div role="status" className="agi-stale">
          {stale ? t("agi.stale") : ""}
        </div>
        {state.result && (
          <AssetGroupImpairmentResult
            result={state.result}
            input={input}
            language={language}
            t={t}
          />
        )}
      </section>
    </>
  );
}
