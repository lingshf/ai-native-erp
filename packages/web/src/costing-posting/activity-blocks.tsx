import { useEffect } from "react";
import { activityCostingText } from "../management/activity-costing-labels.ts";
import { ProductsTable } from "../management/activity-costing-tables.tsx";
import { useActivityCosting } from "../management/use-activity-costing.ts";
import "../management/activity-costing.css";
import type { Language } from "../ui/labels.ts";
import { type PoolChoice, PostingActivitiesTable } from "./activity-table.tsx";
import type { SourceInputs } from "./use-posting-form.ts";

/**
 * GL-COST-03 §1 blocks 2–3 for activity-based costing: MA-7's tables, state and rules, each activity
 * row with its cost pool account. Removing an activity row also removes its account; loading MA-7's
 * sample replaces every activity, so no account chosen for an earlier activity is carried over.
 */
export function ActivityInputsBlock({
  language,
  choice,
  onInputs,
  onRemoveActivity,
  onClearPools,
}: {
  language: Language;
  choice: PoolChoice;
  onInputs: (source: SourceInputs) => void;
  onRemoveActivity: (index: number) => void;
  onClearPools: () => void;
}) {
  const t = activityCostingText(language);
  const activity = useActivityCosting();
  useEffect(
    () => onInputs({ sourceType: "activityCosting", inputs: activity.inputs }),
    [activity.inputs, onInputs],
  );
  const state = {
    ...activity,
    removeActivity: (index: number) => {
      activity.removeActivity(index);
      onRemoveActivity(index);
    },
    loadSample: () => {
      activity.loadSample();
      onClearPools();
    },
  };
  const active = { ...choice, options: choice.options.filter((account) => account.active) };
  const atMax = !state.canAddProduct || !state.canAddActivity;
  return (
    <section className="card activity-costing-inputs" aria-labelledby="activity-costing-inputs">
      <h3 id="activity-costing-inputs">{t("activityCosting.inputs")}</h3>
      <ProductsTable state={state} t={t} />
      <PostingActivitiesTable state={state} t={t} choice={active} />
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
