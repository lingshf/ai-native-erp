import type { ActivityCostingInputs } from "@erp/core/contracts/activity-costing";
import { activityCostingText } from "../management/activity-costing-labels.ts";
import type { Language } from "../ui/labels.ts";
import { ActivitySummary } from "./activity-summary.tsx";
import type { RunDetail } from "./costing-api.ts";
import type { CostingText } from "./costing-labels.ts";
import { PostingLines, type ShownLine, activityOrigin } from "./posting-lines.tsx";

type Run = Extract<RunDetail, { sourceType: "activityCosting" }>;
type Shown = { teaching: boolean; caption: string; language: Language; t: CostingText };

/** GL-COST-03 §1 detail: the products and activities as recorded, in MA-7's words; read only. */
function RecordedInputs({
  inputs,
  language,
}: {
  inputs: ActivityCostingInputs;
  language: Language;
}) {
  const t = activityCostingText(language);
  const { products, activities } = inputs;
  return (
    <>
      <div className="grid-wrap">
        <table className="grid">
          <caption>{t("activityCosting.productsTable")}</caption>
          <thead>
            <tr>
              <th scope="col">{t("activityCosting.productName")}</th>
              <th scope="col">{t("activityCosting.units")}</th>
              <th scope="col">{t("activityCosting.unitDirectCost")}</th>
              <th scope="col">{t("activityCosting.laborHours")}</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a row is its position.
              <tr key={index}>
                <th scope="row">{product.name}</th>
                <td className="num">{product.units}</td>
                <td className="num">{product.unitDirectCost}</td>
                <td className="num">{product.laborHours}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid-wrap">
        <table className="grid">
          <caption>{t("activityCosting.activitiesTable")}</caption>
          <thead>
            <tr>
              <th scope="col">{t("activityCosting.activityName")}</th>
              <th scope="col">{t("activityCosting.cost")}</th>
              <th scope="col">{t("activityCosting.driver")}</th>
              {products.map(({ name }, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: a column is its product's position.
                <th scope="col" key={index}>
                  {t("activityCosting.usageOf", { product: name })}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {activities.map((activity, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a row is its position.
              <tr key={index}>
                <th scope="row">{activity.name}</th>
                <td className="num">{activity.cost}</td>
                <td>{activity.driver}</td>
                {activity.usage.map((quantity, product) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: a cell is its product's position.
                  <td className="num" key={product}>
                    {quantity}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** The work in process account, then each activity's cost pool account. */
function RecordedAccounts({ run, t }: { run: Run; t: CostingText }) {
  return (
    <>
      <h3>{t("costing.accounts")}</h3>
      <dl>
        <div>
          <dt>{t("costing.role.workInProcess")}</dt>
          <dd>{run.accounts.workInProcess}</dd>
        </div>
        {run.accounts.pools.map((pool, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: an account belongs to its activity's row.
          <div key={index}>
            <dt>{t("costing.poolOf", { activity: run.inputs.activities[index]?.name ?? "" })}</dt>
            <dd>{pool}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

/** GL-COST-03 §1 detail: inputs, accounts, summary and lines of an activity costing run. */
export function ActivityRun({
  run,
  lines,
  ...shown
}: Shown & { run: Run; lines: readonly ShownLine<Run["lines"][number]["role"]>[] }) {
  return (
    <>
      <h3>{shown.t("costing.inputs")}</h3>
      <RecordedInputs inputs={run.inputs} language={shown.language} />
      <RecordedAccounts run={run} t={shown.t} />
      <ActivitySummary figures={run.figures} {...shown} />
      <PostingLines
        lines={lines}
        origin={activityOrigin({ t: shown.t })}
        activities={run.inputs.activities.map(({ name }) => name)}
        {...shown}
      />
    </>
  );
}
