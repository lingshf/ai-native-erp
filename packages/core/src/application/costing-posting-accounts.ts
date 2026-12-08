import type { Account } from "@erp/core/domain";
import {
  type CostingAccountCode,
  type CostingLineRole,
  type CostingPostingIssue,
  costingRoles,
} from "@erp/core/contracts/costing-posting";
import type { CostingRoleAccounts } from "./costing-posting-source.ts";

// GL-COST-01 §3: which accounts each role may post to. Control accounts are always refused: this
// posting does not update the inventory or payroll subledgers. GL-COST-02 §3: process costing's
// conversion cost may go to either a labour or an overhead account.

interface RoleKind {
  readonly categories: Readonly<Partial<Record<Account["category"], readonly string[]>>>;
  readonly normalSide: Account["normalSide"];
  readonly purposes: readonly Account["purpose"][];
}
const inventory: RoleKind = {
  categories: { ASSET: ["inventory"] },
  normalSide: "DEBIT",
  purposes: ["general"],
};
const labour: RoleKind = {
  categories: { LIABILITY: ["payables", "otherLiabilities"] },
  normalSide: "CREDIT",
  purposes: ["general", "clearing"],
};
const overhead: RoleKind = {
  categories: { ASSET: ["inventory"], EXPENSE: ["costOfSales", "operatingExpense"] },
  normalSide: "DEBIT",
  purposes: ["general", "clearing"],
};
/** Each role's kinds; an account fits the role when it fits any one of them. */
const roleKinds: Readonly<Record<CostingLineRole, readonly RoleKind[]>> = {
  workInProcess: [inventory],
  finishedGoods: [inventory],
  rawMaterials: [inventory],
  costOfGoodsSold: [
    { categories: { EXPENSE: ["costOfSales"] }, normalSide: "DEBIT", purposes: ["general"] },
  ],
  labour: [labour],
  overhead: [overhead],
  conversion: [labour, overhead],
  activityPool: [overhead],
};

function kindMatches(account: Account, kind: RoleKind): boolean {
  if (!kind.categories[account.category]?.includes(account.reportGroup)) return false;
  return (
    account.normalSide === kind.normalSide &&
    kind.purposes.includes(account.purpose) &&
    account.contraOf === null
  );
}

/** The first rule the account breaks, in the order of §3; undefined when it may take the role. */
export function costingAccountIssue(
  role: CostingLineRole,
  account: Account | undefined,
): CostingAccountCode | undefined {
  if (!account) return "account_missing";
  if (!account.active) return "account_inactive";
  if (account.controlModule !== null || account.purpose === "control") return "account_control";
  if (!account.manualAllowed) return "account_manual";
  return roleKinds[role].some((kind) => kindMatches(account, kind)) ? undefined : "account_kind";
}

/** One issue per rejected role, in the form's order; a code chosen twice fails on its later roles. */
export function costingAccountIssues(
  accounts: CostingRoleAccounts,
  found: ReadonlyMap<string, Account>,
  roles: readonly CostingLineRole[] = costingRoles,
): CostingPostingIssue[] {
  const seen = new Set<string>();
  return roles.flatMap((role): CostingPostingIssue[] => {
    const code = accounts[role] ?? "";
    const duplicate = seen.has(code);
    seen.add(code);
    const issue = duplicate ? "account_duplicate" : costingAccountIssue(role, found.get(code));
    return issue ? [{ path: `accounts.${role}`, code: issue }] : [];
  });
}
