import { useState } from "react";
import type { IntangibleAssetInput } from "@erp/core/contracts/intangible-asset";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as SupportAllocation: the preload lists match, which keeps the first screen
// within its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { IntangibleAssetsInputsCard } from "./intangible-assets-inputs.tsx";
import { type IntangibleText, intangibleAssetsText } from "./intangible-assets-labels.ts";
import { IntangibleAssetsResult } from "./intangible-assets-result.tsx";
import {
  businessKey,
  type IntangibleAssetsState,
  useIntangibleAssets,
} from "./use-intangible-assets.ts";
import "./intangible-assets.css";

/** FA-22's project name, shown on the page only (never sent). */
const sampleName = { zh: "新型电池管理软件", en: "Battery management software" } as const;

/**
 * FAMA-43 (D1129): FA-22's research and development spending and the intangible asset's
 * amortisation and impairment. A teaching calculator: calculated in the browser as the inputs are
 * typed; nothing is read from or written to the books.
 */
export default function IntangibleAssets({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = intangibleAssetsText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page intangible">
          <PageHeader
            title={t("intangible.title")}
            description={t("intangible.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("intangible.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("intangible.teachingTitle")}>
            {t("intangible.teachingSummary")}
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
 * Why ✦ cannot open now, or undefined. Field problems block only a closed ✦ (D1115: `opened`
 * follows each click before the panel has loaded), so an open one can still be collapsed; a
 * pending answer blocks it either way (S59 rule 12).
 */
function blockedReason(
  state: IntangibleAssetsState,
  panel: PanelState,
  opened: boolean,
  t: IntangibleText,
) {
  if (panel.pending) return t("intangible.pending");
  if (state.result || opened) return undefined;
  return t(state.issues.size > 0 ? "intangible.fixFields" : "intangible.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "intangibleAsset") return undefined;
  // The panel captured this page's own target, so the input has the core's shape.
  return businessKey(panel.answered.company, scope.input as unknown as IntangibleAssetInput);
}

/** A value that belongs to one company: another company's reads as the initial one. */
function usePerCompany<T>(company: string, initial: T) {
  const [held, setHeld] = useState({ company, value: initial });
  const value = held.company === company ? held.value : initial;
  return [value, (next: T) => setHeld({ company, value: next })] as const;
}

type WorkspaceProps = { company: string; preferences: Preferences; t: IntangibleText };

/**
 * D933 ② precedent: no Calculate button — the result follows the inputs. One ✦ keyed by the
 * company beside "Amortisation and impairment": a changed input keeps the panel and marks its
 * answer stale (S59 async table); another company starts with no panel.
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useIntangibleAssets(sampleName[language]);
  const [panel, setPanel] = usePerCompany<PanelState>(company, closed);
  const [opened, setOpened] = usePerCompany(company, false);
  const answered = answeredKey(panel);
  const stale = answered !== undefined && answered !== businessKey(company, state.input);
  const blocked = blockedReason(state, panel, opened, t);
  // S59 rule 20: Esc and the panel's own collapse close it without a click on ✦, so onToggle
  // never hears of it; the loaded panel's closing report does.
  const reportPanel = (next: PanelState) => {
    setPanel(next);
    if (!next.open) setOpened(false);
  };
  return (
    <>
      <IntangibleAssetsInputsCard state={state} language={language} t={t} />
      <section className="intangible-results" aria-labelledby="intangible-results">
        <div className="intangible-head">
          <h3 id="intangible-results">{t("intangible.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "intangibleAsset", input: { ...state.input } },
            }}
            teaching={teaching}
            language={language}
            label={t("intangible.explain")}
            ariaLabel={t("intangible.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="intangible-note">{blocked}</p>}
        <p className="intangible-note">{t("intangible.privacy")}</p>
        <div role="status" className="intangible-stale">
          {stale ? t("intangible.stale") : ""}
        </div>
        {state.result && <IntangibleAssetsResult result={state.result} language={language} t={t} />}
      </section>
    </>
  );
}
