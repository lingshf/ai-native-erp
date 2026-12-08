import {
  activityCostingPostingRoles,
  type CostingLineRole,
  type CostingSourceType,
  costingRoles,
  processCostingRoles,
} from "@erp/core/contracts/costing-posting";
import type { CostingJournalRole } from "./costing-posting-keys.ts";

// GL-COST-02 §4 (D1057): the one place a source type picks its journal module, memo and roles.
// Planning, reversal and `sourceRef` all take the module from the run's source type, never from
// request data; job order costing keeps JOBCOST and its GL-COST-01 memo.

/** The account code chosen for each role of one source type. */
export type CostingRoleAccounts = Readonly<Partial<Record<CostingLineRole, string>>>;

export type CostingModule = "JOBCOST" | "PROCCOST" | "ABCCOST";
interface CostingSource {
  readonly module: CostingModule;
  readonly memo: string;
  readonly roles: readonly CostingLineRole[];
}
const sources: Readonly<Record<CostingSourceType, CostingSource>> = {
  jobCosting: { module: "JOBCOST", memo: "分批法成本结转", roles: costingRoles },
  processCosting: { module: "PROCCOST", memo: "分步法成本结转", roles: processCostingRoles },
  activityCosting: {
    module: "ABCCOST",
    memo: "作业成本法成本结转",
    roles: activityCostingPostingRoles,
  },
};

export const costingModule = (sourceType: CostingSourceType) => sources[sourceType].module;

/** The roles of a source type, in its journal's fixed order (§2). */
export const costingRolesOf = (sourceType: CostingSourceType) => sources[sourceType].roles;

/** "分步法成本结转 <batch>", or "分步法成本结转冲销 <batch>" for the reversal. */
export const costingMemo = (
  sourceType: CostingSourceType,
  role: CostingJournalRole,
  sourceRef: string,
) => `${sources[sourceType].memo}${role === "reversal" ? "冲销" : ""} ${sourceRef}`;
