import type { Account } from "@erp/core/domain";
import { formatMinor } from "@erp/core/domain";
import type { ActivityCostingInputs } from "@erp/core/contracts/activity-costing";
import { calculateActivityCosting } from "@erp/core/contracts/activity-costing";
import type {
  ActivityCostingAccounts,
  ActivityCostingRole,
  ActivityPostingFigures,
  CostingPostingIssue,
} from "@erp/core/contracts/costing-posting";
import { hundredths } from "@erp/core/contracts/job-costing";
import { costingAccountIssue } from "./costing-posting-accounts.ts";
import {
  type CostingAmountLine,
  type CostingLinesResult,
  postableLines,
} from "./costing-posting-lines.ts";

// GL-COST-03 §2–§3 (D1060): the one rule turning an MA-7 result into journal lines, in cents. With
// K_j each activity's cost and T = Σ K_j, work in process is debited T and each activity's cost
// pool credited K_j, so the journal balances whatever the rounding. The products' allocations are
// shown only: R = T − Σ shown allocations explains the rounding and never reaches the ledger.

/** An activity costing line carries its own account and the activity row (from 1) it credits. */
export interface ActivityAmountLine extends CostingAmountLine<ActivityCostingRole> {
  readonly account: string;
  readonly activity: number | null;
}
export interface ActivityPosting {
  readonly figures: ActivityPostingFigures;
  readonly planned: CostingLinesResult<ActivityCostingRole, ActivityAmountLine>;
}

const money = (minor: bigint) => formatMinor(Number(minor), 2);

/** §1: the summary, the MA-7 page's own allocations, each rounded once. */
function postingFigures(inputs: ActivityCostingInputs, total: bigint): ActivityPostingFigures {
  const result = calculateActivityCosting(inputs);
  if (result.status !== "value") throw new Error("activity costing posting of invalid inputs");
  const products = result.products.map(({ name, abcOverhead }) => ({ name, abcOverhead }));
  const allocated = products.reduce((sum, { abcOverhead }) => sum + hundredths(abcOverhead), 0n);
  return {
    totalCost: money(total),
    products,
    allocatedShown: money(allocated),
    roundingAdjustment: money(total - allocated),
  };
}

/** The §2 lines for inputs that passed every MA-7 rule and one pool account per activity. */
export function activityPosting(
  inputs: ActivityCostingInputs,
  accounts: ActivityCostingAccounts,
): ActivityPosting {
  const costs = inputs.activities.map(({ cost }) => hundredths(cost));
  const total = costs.reduce((sum, cost) => sum + cost, 0n);
  const wip = { role: "workInProcess", account: accounts.workInProcess, activity: null } as const;
  const pools = costs.map(
    (credit, index): ActivityAmountLine => ({
      role: "activityPool",
      account: accounts.pools[index] ?? "",
      activity: index + 1,
      debit: 0n,
      credit,
    }),
  );
  const planned = postableLines<ActivityCostingRole, ActivityAmountLine>([
    { ...wip, debit: total, credit: 0n },
    ...pools,
  ]);
  return { figures: postingFigures(inputs, total), planned };
}

/** §3: pools may share an account, but none may be the work in process account. */
export function activityAccountIssues(
  accounts: ActivityCostingAccounts,
  found: ReadonlyMap<string, Account>,
): CostingPostingIssue[] {
  const { workInProcess, pools } = accounts;
  const wip = costingAccountIssue("workInProcess", found.get(workInProcess));
  return [
    ...(wip ? [{ path: "accounts.workInProcess", code: wip } as const] : []),
    ...pools.flatMap((pool, index): CostingPostingIssue[] => {
      const code =
        pool === workInProcess
          ? "account_duplicate"
          : costingAccountIssue("activityPool", found.get(pool));
      return code ? [{ path: `accounts.pools.${index}`, code }] : [];
    }),
  ];
}

/** The activity row each posted line credits, rebuilt from stored inputs: zero costs post no line. */
export function activityOfLines(inputs: ActivityCostingInputs): (number | null)[] {
  const credited = inputs.activities.flatMap(({ cost }, index) =>
    hundredths(cost) > 0n ? [index + 1] : [],
  );
  return [null, ...credited];
}
