import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
// Same import order as FvociDebt and DebtInvestment: the preload lists match, which keeps the first
// screen within its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { FairValueInvestmentInputsCard } from "./fair-value-investment-inputs.tsx";
import {
  type FairValueInvestmentText,
  fairValueInvestmentText,
} from "./fair-value-investment-labels.ts";
import { FairValueInvestmentResult } from "./fair-value-investment-result.tsx";
import {
  type FairValueInvestmentState,
  useFairValueInvestment,
} from "./use-fair-value-investment.ts";
import "./fair-value-investment.css";

/**
 * FAMA-35 (D1068): FA-17's equity investment classified at FVTPL and designated at FVOCI, side by
 * side on the same inputs — the two columns, the fair-value table and both journal previews. A
 * teaching calculator: calculated in the browser as the inputs are typed; nothing is read from or
 * written to the books.
 */
export default function FairValueInvestment({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = fairValueInvestmentText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page fair-value-investment">
          <PageHeader
            title={t("fairValueInvestment.title")}
            description={t("fairValueInvestment.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("fairValueInvestment.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("fairValueInvestment.teachingTitle")}>
            {t("fairValueInvestment.teaching")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);

type Shared = { company: string; preferences: Preferences; t: FairValueInvestmentText };

/** Why the ✦ cannot open, shown beside it and as its description; undefined once there is a result. */
function blockedReason(state: FairValueInvestmentState, t: FairValueInvestmentText) {
  if (state.result) return undefined;
  const reason = state.issues.size ? "fixFields" : "incomplete";
  return `${t(`fairValueInvestment.${reason}`)} ${t("fairValueInvestment.explainBlocked")}`;
}

/**
 * The read-only ✦ beside the results heading; until every field is valid it is blocked (D1110) and
 * says why. The blocked button has its own key, so an open panel closes when a field breaks.
 */
function ExplainButton({
  company,
  state,
  preferences,
  t,
}: Shared & { state: FairValueInvestmentState }) {
  const { language, teaching } = preferences;
  const blocked = blockedReason(state, t);
  return (
    <>
      <InterpretButton
        key={`${company} ${blocked ? "blocked" : JSON.stringify(state.inputs)}`}
        target={{
          company,
          month: thisMonth(),
          scope: { kind: "fairValueInvestment", inputs: { ...state.inputs } },
        }}
        teaching={teaching}
        language={language}
        label={t("fairValueInvestment.explain")}
        blocked={blocked}
      />
      {blocked && (
        <span id="fair-value-investment-blocked" className="fair-value-investment-note">
          {blocked}
        </span>
      )}
    </>
  );
}

/** D933 ② precedent: no Calculate button — the result follows the inputs. */
function Workspace(props: Shared) {
  const { preferences, t } = props;
  const { language, teaching } = preferences;
  const state = useFairValueInvestment();
  return (
    <>
      <FairValueInvestmentInputsCard state={state} language={language} t={t} />
      <section
        className="fair-value-investment-results"
        aria-labelledby="fair-value-investment-results"
      >
        <div className="fair-value-investment-head">
          <h3 id="fair-value-investment-results">{t("fairValueInvestment.results")}</h3>
          <ExplainButton state={state} {...props} />
        </div>
        {state.result && (
          <FairValueInvestmentResult
            result={state.result}
            language={language}
            teaching={teaching}
            t={t}
          />
        )}
      </section>
    </>
  );
}
