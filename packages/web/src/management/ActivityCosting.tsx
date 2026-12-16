import type { ActivityCostingInputs } from "@erp/core/contracts/activity-costing";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { type ActivityCostingText, activityCostingText } from "./activity-costing-labels.ts";
import { ActivityCostingResults } from "./activity-costing-result.tsx";
import { ActivitiesTable, ProductsTable } from "./activity-costing-tables.tsx";
import { CompanyPage } from "./company-page.tsx";
import { type ActivityCostingState, useActivityCosting } from "./use-activity-costing.ts";
import "./activity-costing.css";

/**
 * FAMA-15 (D923, D933): activity-based costing against one labor-hour rate (MA-7). Calculated in
 * the browser as the inputs are typed; nothing is read from or written to the books.
 */
export function ActivityCosting({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = activityCostingText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page activity-costing">
          <PageHeader
            title={t("activityCosting.title")}
            description={t("activityCosting.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("activityCosting.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("activityCosting.teachingTitle")}>
            {t("activityCosting.teaching")}
          </TeachingTip>
          <ActivityCostingWorkspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

/** The two input tables under the one-line method, the add buttons and the MA-7 sample button. */
function InputsCard({ state, t }: { state: ActivityCostingState; t: ActivityCostingText }) {
  const atMax = !state.canAddProduct || !state.canAddActivity;
  return (
    <section className="card activity-costing-inputs" aria-labelledby="activity-costing-inputs">
      <h3 id="activity-costing-inputs">{t("activityCosting.inputs")}</h3>
      <p className="activity-costing-method">{t("activityCosting.method")}</p>
      <ProductsTable state={state} t={t} />
      <ActivitiesTable state={state} t={t} />
      <div className="ui-form-actions">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!state.canAddProduct}
          onClick={state.addProduct}
        >
          {t("activityCosting.addProduct")}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!state.canAddActivity}
          onClick={state.addActivity}
        >
          {t("activityCosting.addActivity")}
        </button>
        {atMax && <span className="activity-costing-note">{t("activityCosting.maxRows")}</span>}
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("activityCosting.sample")}
        </button>
      </div>
    </section>
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);
const sentInputs = ({ products, activities }: ActivityCostingInputs) => ({
  products: products.map((product) => ({ ...product })),
  activities: activities.map((activity) => ({ ...activity, usage: [...activity.usage] })),
});

/** Why the ✦ cannot open, shown beside it and as its description; undefined once there is a result. */
function blockedReason(state: ActivityCostingState, t: ActivityCostingText) {
  return state.result
    ? undefined
    : `${t("activityCosting.incomplete")} ${t("activityCosting.explainBlocked")}`;
}

/**
 * The read-only ✦ under the results; until there is a result it is blocked (D1110) and says why.
 * The blocked button has its own key, so an open panel closes when an input breaks.
 */
function ExplainButton({
  company,
  state,
  preferences,
  t,
}: {
  company: string;
  state: ActivityCostingState;
  preferences: Preferences;
  t: ActivityCostingText;
}) {
  const { language, teaching } = preferences;
  const blocked = blockedReason(state, t);
  return (
    <>
      <InterpretButton
        key={`${company} ${blocked ? "blocked" : JSON.stringify(state.inputs)}`}
        target={{
          company,
          month: thisMonth(),
          scope: { kind: "activityCosting", inputs: sentInputs(state.inputs) },
        }}
        teaching={teaching}
        language={language}
        label={t("activityCosting.explain")}
        blocked={blocked}
      />
      {blocked && (
        <span id="activity-costing-blocked" className="activity-costing-note">
          {blocked}
        </span>
      )}
    </>
  );
}

/**
 * D933 ②: no Calculate button — the results follow the inputs. While an input is broken there is
 * no result and the ✦ button is blocked, saying why.
 */
function ActivityCostingWorkspace({
  company,
  preferences,
}: {
  company: string;
  preferences: Preferences;
}) {
  const { language, teaching } = preferences;
  const t = activityCostingText(language);
  const state = useActivityCosting();
  const { result } = state;
  return (
    <>
      <InputsCard state={state} t={t} />
      {result && (
        <ActivityCostingResults result={result} language={language} teaching={teaching} t={t} />
      )}
      <div className="activity-costing-ai">
        <ExplainButton company={company} state={state} preferences={preferences} t={t} />
      </div>
    </>
  );
}
