import type { ActivityCostingProduct } from "@erp/core/contracts/activity-costing";
import { ActivityCostingCell } from "./activity-costing-cell.tsx";
import type { ActivityCostingKey, ActivityCostingText } from "./activity-costing-labels.ts";
import { type ActivityCostingState, issueSpot } from "./use-activity-costing.ts";

type Props = { state: ActivityCostingState; t: ActivityCostingText };

const productFields = ["name", "units", "unitDirectCost", "laborHours"] as const;
const productHeads: Record<keyof ActivityCostingProduct, ActivityCostingKey> = {
  name: "activityCosting.productName",
  units: "activityCosting.units",
  unitDirectCost: "activityCosting.unitDirectCost",
  laborHours: "activityCosting.laborHours",
};
const activityFields = ["name", "cost", "driver"] as const;
const activityHeads: Record<(typeof activityFields)[number], ActivityCostingKey> = {
  name: "activityCosting.activityName",
  cost: "activityCosting.cost",
  driver: "activityCosting.driver",
};

/** A row's name as typed, else "Product 2" / "Activity 3", for headers and spoken labels. */
const rowName = (name: string, t: ActivityCostingText, key: ActivityCostingKey, row: number) =>
  name.trim() || t(key, { row });

function RemoveButton({
  label,
  disabled,
  onClick,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" className="btn btn-secondary" disabled={disabled} onClick={onClick}>
      {label}
    </button>
  );
}

function ActionsHead({ t }: { t: ActivityCostingText }) {
  return (
    <th scope="col">
      <span className="visually-hidden">{t("activityCosting.actions")}</span>
    </th>
  );
}

/** FAMA-15 (D923): one row per product — name, units, unit direct cost and direct labor hours. */
export function ProductsTable({ state, t }: Props) {
  const products = state.inputs.products;
  return (
    <div className="grid-wrap scroll-hint">
      <table className="grid activity-costing-table">
        <caption>{t("activityCosting.productsTable")}</caption>
        <thead>
          <tr>
            {productFields.map((field) => (
              <th scope="col" key={field}>
                {t(productHeads[field])}
              </th>
            ))}
            <ActionsHead t={t} />
          </tr>
        </thead>
        <tbody>
          {products.map((product, index) => {
            const row = index + 1;
            const name = rowName(product.name, t, "activityCosting.productN", row);
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: a row is its position; values are controlled.
              <tr key={index}>
                {productFields.map((field) => (
                  <td key={field}>
                    <ActivityCostingCell
                      id={`activity-costing-product-${row}-${field}`}
                      label={t("activityCosting.fieldOf", {
                        field: t(productHeads[field]),
                        row: name,
                      })}
                      value={product[field]}
                      codes={[state.issues.get(issueSpot("products", row, field))]}
                      decimal={field !== "name"}
                      t={t}
                      onChange={(value) => state.setProduct(index, field, value)}
                    />
                  </td>
                ))}
                <td>
                  <RemoveButton
                    label={t("activityCosting.remove", { row: name })}
                    disabled={products.length === 1}
                    onClick={() => state.removeProduct(index)}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/**
 * FAMA-15 (D923): one row per activity — name, cost, driver and one driver quantity per product.
 * A driver total of 0 is the whole row's problem, so it is shown under the activity's name.
 */
export function ActivitiesTable({ state, t }: Props) {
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
            {activityFields.map((field) => (
              <th scope="col" key={field}>
                {t(activityHeads[field])}
              </th>
            ))}
            {productNames.map((product, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a column is its product's position.
              <th scope="col" key={index}>
                {t("activityCosting.usageOf", { product })}
              </th>
            ))}
            <ActionsHead t={t} />
          </tr>
        </thead>
        <tbody>
          {activities.map((activity, index) => {
            const row = index + 1;
            const name = rowName(activity.name, t, "activityCosting.activityN", row);
            const issue = (field: string, product?: number) =>
              state.issues.get(issueSpot("activities", row, field, product));
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: a row is its position; values are controlled.
              <tr key={index}>
                {activityFields.map((field) => (
                  <td key={field}>
                    <ActivityCostingCell
                      id={`activity-costing-activity-${row}-${field}`}
                      label={t("activityCosting.fieldOf", {
                        field: t(activityHeads[field]),
                        row: name,
                      })}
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
                      label={t("activityCosting.fieldOf", {
                        field: t("activityCosting.usageOf", {
                          product: productNames[product] ?? "",
                        }),
                        row: name,
                      })}
                      value={quantity}
                      codes={[issue("usage", product + 1)]}
                      t={t}
                      onChange={(value) => state.setUsage(index, product, value)}
                    />
                  </td>
                ))}
                <td>
                  <RemoveButton
                    label={t("activityCosting.remove", { row: name })}
                    disabled={activities.length === 1}
                    onClick={() => state.removeActivity(index)}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
