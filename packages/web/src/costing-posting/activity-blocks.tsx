import { useEffect } from "react";
import type { ActivityCostingInputs } from "@erp/core/contracts/activity-costing";
import type { AccountDto } from "@erp/core/contracts/master-data";
import { activityCostingText } from "../management/activity-costing-labels.ts";
import { ActivitiesTable, ProductsTable } from "../management/activity-costing-tables.tsx";
import { useActivityCosting } from "../management/use-activity-costing.ts";
import "../management/activity-costing.css";
import type { Language } from "../ui/labels.ts";
import { AccountField } from "./account-fields.tsx";
import type { Refusal } from "./costing-api.ts";
import type { CostingText } from "./costing-labels.ts";
import type { SourceInputs } from "./use-posting-form.ts";

/**
 * GL-COST-03 §1 block 2 for activity-based costing: MA-7's two tables, state and rules. Removing an
 * activity row also removes its cost pool account, so each account stays beside its activity.
 */
export function ActivityInputsBlock({
  language,
  onInputs,
  onRemoveActivity,
}: {
  language: Language;
  onInputs: (source: SourceInputs) => void;
  onRemoveActivity: (index: number) => void;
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
  };
  const atMax = !state.canAddProduct || !state.canAddActivity;
  return (
    <section className="card activity-costing-inputs" aria-labelledby="activity-costing-inputs">
      <h3 id="activity-costing-inputs">{t("activityCosting.inputs")}</h3>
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

const poolRole = "activityPool" as const;

/** GL-COST-03 §1 block 3: one cost pool account per activity row, named after the activity. */
export function PoolFields({
  inputs,
  pools,
  options,
  refusals,
  language,
  t,
  onChange,
}: {
  inputs: ActivityCostingInputs | null;
  pools: readonly string[];
  options: readonly AccountDto[];
  refusals: readonly Refusal[];
  language: Language;
  t: CostingText;
  onChange: (index: number, code: string) => void;
}) {
  const named = activityCostingText(language);
  const active = options.filter((account) => account.active);
  return (inputs?.activities ?? []).map(({ name }, index) => {
    const activity = name.trim() || named("activityCosting.activityN", { row: index + 1 });
    return (
      <AccountField
        // biome-ignore lint/suspicious/noArrayIndexKey: an account belongs to its activity's row.
        key={index}
        role={poolRole}
        id={`costing-account-pool-${index + 1}`}
        label={t("costing.poolOf", { activity })}
        value={pools[index] ?? ""}
        options={active}
        refusal={refusals.find((refusal) => refusal.path === `accounts.pools.${index}`)}
        t={t}
        onChange={(code) => onChange(index, code)}
      />
    );
  });
}
