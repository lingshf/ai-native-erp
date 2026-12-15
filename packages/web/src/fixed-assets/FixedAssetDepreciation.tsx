import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
// Same import order as BondPayable: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { FixedAssetDepreciationInputsCard } from "./fixed-asset-depreciation-inputs.tsx";
import {
  type DepreciationText,
  fixedAssetDepreciationText,
} from "./fixed-asset-depreciation-labels.ts";
import { FixedAssetDepreciationResult } from "./fixed-asset-depreciation-result.tsx";
import { ComparisonTable } from "./fixed-asset-depreciation-tables.tsx";
import {
  type FixedAssetDepreciationState,
  useFixedAssetDepreciation,
} from "./use-fixed-asset-depreciation.ts";
import "./fixed-asset-depreciation.css";

/**
 * FAMA-38 (D1086): FA-20's three depreciation methods side by side, the selected method's schedule
 * and its first-year entry. A teaching calculator: calculated in the browser as the inputs are
 * typed; nothing is read from or written to the books.
 */
export default function FixedAssetDepreciation({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = fixedAssetDepreciationText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page depreciation">
          <PageHeader
            title={t("depreciation.title")}
            description={t("depreciation.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("depreciation.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("depreciation.teachingTitle")}>
            {t("depreciation.teachingSummary")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);

/** Why the ✦ cannot open, shown beside it and as its description; undefined once there is a result. */
function blockedReason(state: FixedAssetDepreciationState, t: DepreciationText) {
  if (state.result) return undefined;
  const fix = t(state.hasProblems ? "depreciation.fixFields" : "depreciation.incomplete");
  return `${fix} ${t("depreciation.explainBlocked")}`;
}

/**
 * The read-only ✦ beside the results heading; blocked (D1110), saying why, until the inputs are
 * valid. The blocked button has its own key, so an open panel closes when the inputs break.
 * FAMA-40 (D1091, D1094): back from units of production the panel stays (keyed by `explained`),
 * marked as changed beside it (AI-26 precedent) until a re-send is answered.
 */
function ExplainButton({
  company,
  state,
  preferences,
  t,
}: {
  company: string;
  state: FixedAssetDepreciationState;
  preferences: Preferences;
  t: DepreciationText;
}) {
  const { language, teaching } = preferences;
  const blocked = blockedReason(state, t);
  return (
    <>
      <InterpretButton
        key={`${company} ${blocked ? "blocked" : JSON.stringify(state.explained)}`}
        target={{
          company,
          month: thisMonth(),
          scope: { kind: "fixedAssetDepreciation", inputs: { ...state.inputs } },
        }}
        teaching={teaching}
        language={language}
        label={t("depreciation.explain")}
        onPanel={state.onPanel}
        abortKey={state.abortKey}
        blocked={blocked}
      />
      {blocked && (
        <span id="depreciation-blocked" className="depreciation-note">
          {blocked}
        </span>
      )}
    </>
  );
}

/**
 * D933 ② precedent: no Calculate button — the result follows the inputs. FAMA-40: while units of
 * production waits for its units, the yearly comparison alone.
 */
function Workspace({ company, preferences }: { company: string; preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = fixedAssetDepreciationText(language);
  const state = useFixedAssetDepreciation();
  return (
    <>
      <FixedAssetDepreciationInputsCard state={state} language={language} t={t} />
      <section className="depreciation-results" aria-labelledby="depreciation-results">
        <div className="depreciation-head">
          <h3 id="depreciation-results">{t("depreciation.results")}</h3>
          <ExplainButton company={company} state={state} preferences={preferences} t={t} />
          {state.changed && (
            <MessageBar tone="warning" role="status">
              {t("depreciation.resultChanged")}
            </MessageBar>
          )}
        </div>
        {state.result ? (
          <FixedAssetDepreciationResult
            result={state.result}
            language={language}
            teaching={teaching}
            t={t}
          />
        ) : (
          state.comparison && (
            <ComparisonTable result={state.comparison} language={language} t={t} />
          )
        )}
      </section>
    </>
  );
}
