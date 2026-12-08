// GL-COST-03: MA-7's inputs as batch ABC-2026-11 on 2026-11-30, the three activities sharing the
// overhead account 5101 as their cost pool, for the activity costing HTTP, scenario and GUI tests.
import type {
  ActivityCostingAccounts,
  ActivityCostingPostingRequest,
} from "@erp/core/contracts/costing-posting";
import { ma7ActivityCosting } from "@erp/core/textbook";

export const activityAccounts: ActivityCostingAccounts = {
  workInProcess: "1410",
  pools: ["5101", "5101", "5101"],
};
export const activityRequest = (
  changes: Partial<ActivityCostingPostingRequest> = {},
): ActivityCostingPostingRequest => ({
  sourceType: "activityCosting",
  sourceRef: "ABC-2026-11",
  accountingDate: "2026-11-30",
  inputs: ma7ActivityCosting.inputs,
  accounts: activityAccounts,
  ...changes,
});
/** The sample with activity `index` changed by `patch`. */
export const withActivity = (
  index: number,
  patch: Partial<ActivityCostingPostingRequest["inputs"]["activities"][number]>,
) => ({
  ...ma7ActivityCosting.inputs,
  activities: ma7ActivityCosting.inputs.activities.map((activity, at) =>
    at === index ? { ...activity, ...patch } : activity,
  ),
});
