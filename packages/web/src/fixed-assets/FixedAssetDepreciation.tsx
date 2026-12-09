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

/**
 * The read-only ✦ beside the results heading; disabled, saying why, until the inputs are valid.
 * FAMA-40 (D1091, D1094): back from units of production the panel stays, marked as changed (AI-26
 * precedent) until a re-send is answered; see `.depreciation-head` below.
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
  if (state.result)
    return (
      <>
        <InterpretButton
          key={`${company} ${JSON.stringify(state.explained)}`}
          target={{
            company,
            month: thisMonth(),
            scope: { kind: "fixedAssetDepreciation", inputs: { ...state.inputs } },
          }}
          teaching={teaching}
          language={language}
          label={t("depreciation.explain")}
        />
        {!!state.changed && (
          <MessageBar tone="warning" role="status">
            {t("depreciation.resultChanged")}
          </MessageBar>
        )}
      </>
    );
  return (
    <>
      <button
        type="button"
        className="btn btn-secondary"
        disabled
        aria-describedby="depreciation-blocked"
      >
        ✦ {t("depreciation.explain")}
      </button>
      <span id="depreciation-blocked" className="depreciation-note">
        {t(state.hasProblems ? "depreciation.fixFields" : "depreciation.incomplete")}{" "}
        {t("depreciation.explainBlocked")}
      </span>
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
        {/* The shared panel is not changed (D1094): its form submit bubbles here, and on an answer
            it focuses the `.ai-result` article (FOCUS-03), on a failure the question. */}
        <div
          className="depreciation-head"
          onSubmit={() => state.step(1, 2)}
          onFocus={(event) => event.target.matches(".ai-result") && state.step(2, 0)}
        >
          <h3 id="depreciation-results">{t("depreciation.results")}</h3>
          <ExplainButton company={company} state={state} preferences={preferences} t={t} />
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
