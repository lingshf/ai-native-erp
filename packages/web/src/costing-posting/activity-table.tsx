import type { ActivityCostingInputs } from "@erp/core/contracts/activity-costing";
import type { AccountDto } from "@erp/core/contracts/master-data";
import { ActivityCostingCell } from "../management/activity-costing-cell.tsx";
import type {
  ActivityCostingKey,
  ActivityCostingText,
} from "../management/activity-costing-labels.ts";
import { type ActivityCostingState, issueSpot } from "../management/use-activity-costing.ts";
import { AccountField } from "./account-fields.tsx";
import type { Refusal } from "./costing-api.ts";
import type { CostingText } from "./costing-labels.ts";

/** What a row needs for its cost pool account (§1 block 3), beside MA-7's state and labels. */
export type PoolChoice = {
  pools: readonly string[];
  options: readonly AccountDto[];
  refusals: readonly Refusal[];
  costing: CostingText;
  onPool: (index: number, code: string) => void;
};
type Props = { state: ActivityCostingState; t: ActivityCostingText; choice: PoolChoice };
type Activity = ActivityCostingInputs["activities"][number];

const fields = ["name", "cost", "driver"] as const;
const heads: Record<(typeof fields)[number], ActivityCostingKey> = {
  name: "activityCosting.activityName",
  cost: "activityCosting.cost",
  driver: "activityCosting.driver",
};

const rowName = (name: string, t: ActivityCostingText, key: ActivityCostingKey, row: number) =>
  name.trim() || t(key, { row });
const poolRole = "activityPool" as const;

/** One activity: name → cost → driver → one quantity per product → its cost pool account. */
function ActivityRow({
  activity,
  index,
  productNames,
  state,
  t,
  choice,
}: Props & { activity: Activity; index: number; productNames: readonly string[] }) {
  const row = index + 1;
  const name = rowName(activity.name, t, "activityCosting.activityN", row);
  const issue = (field: string, product?: number) =>
    state.issues.get(issueSpot("activities", row, field, product));
  const label = (field: string) => t("activityCosting.fieldOf", { field, row: name });
  return (
    <tr>
      {fields.map((field) => (
        <td key={field}>
          <ActivityCostingCell
            id={`activity-costing-activity-${row}-${field}`}
            label={label(t(heads[field]))}
            value={activity[field]}
            codes={field === "name" ? [issue(field), issue("usage")] : [issue(field)]}
            decimal={field === "cost"}
            t={t}
            onChange={(value) => state.setActivity(index, field, value)}
          />
        </td>
      ))}
      {activity.usage.map((quantity, product) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a cell is its product's position.
        <td key={product}>
          <ActivityCostingCell
            id={`activity-costing-activity-${row}-usage-${product + 1}`}
            label={label(t("activityCosting.usageOf", { product: productNames[product] ?? "" }))}
            value={quantity}
            codes={[issue("usage", product + 1)]}
            t={t}
            onChange={(value) => state.setUsage(index, product, value)}
          />
        </td>
      ))}
      <td>
        <AccountField
          role={poolRole}
          id={`costing-account-pool-${row}`}
          label={choice.costing("costing.poolOf", { activity: name })}
          hideLabel
          value={choice.pools[index] ?? ""}
          options={choice.options}
          refusal={choice.refusals.find(({ path }) => path === `accounts.pools.${index}`)}
          t={choice.costing}
          onChange={(code) => choice.onPool(index, code)}
        />
      </td>
      <td>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={state.inputs.activities.length === 1}
          onClick={() => state.removeActivity(index)}
        >
          {t("activityCosting.remove", { row: name })}
        </button>
      </td>
    </tr>
  );
}

/**
 * GL-COST-03 §1 / readability: MA-7's activity table with each activity's cost pool account in its
 * own row, so Tab goes name → cost → driver → quantities → account. MA-7's page keeps its own
 * table unchanged (AC12); the cells, state and labels are MA-7's.
 */
export function PostingActivitiesTable(props: Props) {
  const { state, t, choice } = props;
  const { products, activities } = state.inputs;
  const productNames = products.map(({ name }, index) =>
    rowName(name, t, "activityCosting.productN", index + 1),
  );
  return (
    <div className="grid-wrap scroll-hint">
      <table className="grid activity-costing-table">
        <caption>{t("activityCosting.activitiesTable")}</caption>
        <thead>
          <tr>
            {fields.map((field) => (
              <th scope="col" key={field}>
                {t(heads[field])}
              </th>
            ))}
            {productNames.map((product, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a column is its product's position.
              <th scope="col" key={index}>
                {t("activityCosting.usageOf", { product })}
              </th>
            ))}
            <th scope="col">{choice.costing("costing.role.activityPool")}</th>
            <th scope="col">
              <span className="visually-hidden">{t("activityCosting.actions")}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {activities.map((activity, index) => (
            <ActivityRow
              // biome-ignore lint/suspicious/noArrayIndexKey: a row is its position; values are controlled.
              key={index}
              activity={activity}
              index={index}
              productNames={productNames}
              {...props}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
