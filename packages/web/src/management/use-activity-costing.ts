import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ACTIVITY_COSTING_MAX_ROWS,
  type ActivityCostingActivity,
  type ActivityCostingInputs,
  type ActivityCostingIssue,
  type ActivityCostingProduct,
  calculateActivityCosting,
} from "@erp/core/contracts/activity-costing";

/** Teaching sample MA-7 (FAMA-15), the same numbers as `@erp/core/textbook` `ma7ActivityCosting.inputs`. */
export const ma7Inputs: ActivityCostingInputs = {
  products: [
    { name: "A（标准款）", units: "1000", unitDirectCost: "70", laborHours: "4000" },
    { name: "B（定制款）", units: "200", unitDirectCost: "150", laborHours: "1000" },
  ],
  activities: [
    { name: "生产准备", cost: "30000", driver: "准备次数", usage: ["10", "20"] },
    { name: "质量检验", cost: "20000", driver: "检验次数", usage: ["40", "60"] },
    { name: "机器运行", cost: "50000", driver: "机器小时", usage: ["4000", "1000"] },
  ],
};
const blankProduct: ActivityCostingProduct = {
  name: "",
  units: "",
  unitDirectCost: "",
  laborHours: "",
};
const blankActivity = (products: number): ActivityCostingActivity => ({
  name: "",
  cost: "",
  driver: "",
  usage: Array.from({ length: products }, () => ""),
});
const blankInputs: ActivityCostingInputs = {
  products: [blankProduct],
  activities: [blankActivity(1)],
};

/** Where an issue is shown: `products-1-units`, `activities-2-usage-1`, or an activity's row. */
export const issueSpot = (
  table: ActivityCostingIssue["table"],
  row: number,
  field: string,
  product?: number,
) => [table, row, field, ...(product === undefined ? [] : [product])].join("-");

function typedValue(inputs: ActivityCostingInputs, issue: ActivityCostingIssue): string {
  const { table, row = 1, field, product } = issue;
  if (table === "products")
    return inputs.products[row - 1]?.[field as keyof ActivityCostingProduct] ?? "";
  const activity = inputs.activities[row - 1];
  if (field === "usage") return product === undefined ? "-" : (activity?.usage[product - 1] ?? "");
  return activity?.[field as Exclude<keyof ActivityCostingActivity, "usage">] ?? "";
}

/** Each issue by its spot; an empty field is not yet an error, so its issue is left out. */
function issuesBySpot(inputs: ActivityCostingInputs, issues: readonly ActivityCostingIssue[]) {
  return new Map(
    issues.flatMap((issue) => {
      const { table, row, field, product, code } = issue;
      if (row === undefined || field === undefined || typedValue(inputs, issue) === "") return [];
      return [[issueSpot(table, row, field, product), code] as const];
    }),
  );
}

const replaced = <T>(rows: readonly T[], index: number, row: T) =>
  rows.map((item, at) => (at === index ? row : item));
const without = <T>(rows: readonly T[], index: number) => rows.filter((_item, at) => at !== index);

/**
 * FAMA-15 (D923, D933 ②): the product and activity tables, calculated in the browser as they are
 * typed with the same core function the `activityCosting` interpret scope runs on the server.
 * Each activity keeps one driver quantity per product, so adding or removing a product does too.
 */
export function useActivityCosting() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-16 (D962): the deep link `?sample=MA-7` is the first state, as on FA-6
  // (FLAKE-15), so it is never written over what the user has typed. The effect only takes it out of
  // the address. Kept in this chunk: a shared hook costs a chunk on every page (bundle budget).
  const [inputs, setInputs] = useState<ActivityCostingInputs>(() =>
    params.get("sample") === "MA-7" ? ma7Inputs : blankInputs,
  );
  useEffect(() => {
    if (params.get("sample") !== "MA-7") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const { products, activities } = inputs;
  const calculated = calculateActivityCosting(inputs);
  const issues = calculated.status === "invalid" ? calculated.issues : [];
  return {
    inputs,
    setProduct: (index: number, field: keyof ActivityCostingProduct, value: string) =>
      setInputs({
        products: replaced(products, index, { ...products[index]!, [field]: value }),
        activities,
      }),
    setActivity: (index: number, field: "name" | "cost" | "driver", value: string) =>
      setInputs({
        products,
        activities: replaced(activities, index, { ...activities[index]!, [field]: value }),
      }),
    setUsage: (index: number, product: number, value: string) => {
      const activity = activities[index]!;
      const usage = replaced(activity.usage, product, value);
      setInputs({ products, activities: replaced(activities, index, { ...activity, usage }) });
    },
    canAddProduct: products.length < ACTIVITY_COSTING_MAX_ROWS,
    canAddActivity: activities.length < ACTIVITY_COSTING_MAX_ROWS,
    addProduct: () =>
      setInputs({
        products: [...products, blankProduct],
        activities: activities.map((activity) => ({ ...activity, usage: [...activity.usage, ""] })),
      }),
    removeProduct: (index: number) =>
      setInputs({
        products: without(products, index),
        activities: activities.map((activity) => ({
          ...activity,
          usage: without(activity.usage, index),
        })),
      }),
    addActivity: () =>
      setInputs({ products, activities: [...activities, blankActivity(products.length)] }),
    removeActivity: (index: number) =>
      setInputs({ products, activities: without(activities, index) }),
    loadSample: () => setInputs(ma7Inputs),
    issues: issuesBySpot(inputs, issues),
    result: calculated.status === "value" ? calculated : undefined,
  };
}

export type ActivityCostingState = ReturnType<typeof useActivityCosting>;
