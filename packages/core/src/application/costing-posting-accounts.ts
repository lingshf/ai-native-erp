import type { Account } from "@erp/core/domain";
import {
  type CostingAccountCode,
  type CostingAccounts,
  type CostingPostingIssue,
  type CostingRole,
  costingRoles,
} from "@erp/core/contracts/costing-posting";

// GL-COST-01 §3: which accounts each role may post to. Control accounts are always refused: this
// posting does not update the inventory or payroll subledgers.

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
const roleKinds: Readonly<Record<CostingRole, RoleKind>> = {
  workInProcess: inventory,
  finishedGoods: inventory,
  rawMaterials: inventory,
  costOfGoodsSold: {
    categories: { EXPENSE: ["costOfSales"] },
    normalSide: "DEBIT",
    purposes: ["general"],
  },
  labour: {
    categories: { LIABILITY: ["payables", "otherLiabilities"] },
    normalSide: "CREDIT",
    purposes: ["general", "clearing"],
  },
  overhead: {
    categories: { ASSET: ["inventory"], EXPENSE: ["costOfSales", "operatingExpense"] },
    normalSide: "DEBIT",
    purposes: ["general", "clearing"],
  },
};

function kindMatches(account: Account, kind: RoleKind): boolean {
  const groups = kind.categories[account.category];
  return (
    groups !== undefined &&
    groups.includes(account.reportGroup) &&
    account.normalSide === kind.normalSide &&
    kind.purposes.includes(account.purpose) &&
    account.contraOf === null
  );
}

/** The first rule the account breaks, in the order of §3; undefined when it may take the role. */
export function costingAccountIssue(
  role: CostingRole,
  account: Account | undefined,
): CostingAccountCode | undefined {
  if (!account) return "account_missing";
  if (!account.active) return "account_inactive";
  if (account.controlModule !== null || account.purpose === "control") return "account_control";
  if (!account.manualAllowed) return "account_manual";
  return kindMatches(account, roleKinds[role]) ? undefined : "account_kind";
}

/** One issue per rejected role, in the form's order; a code chosen twice fails on its later roles. */
export function costingAccountIssues(
  accounts: CostingAccounts,
  found: ReadonlyMap<string, Account>,
): CostingPostingIssue[] {
  const seen = new Set<string>();
  return costingRoles.flatMap((role): CostingPostingIssue[] => {
    const code = accounts[role];
    const duplicate = seen.has(code);
    seen.add(code);
    const issue = duplicate ? "account_duplicate" : costingAccountIssue(role, found.get(code));
    return issue ? [{ path: `accounts.${role}`, code: issue }] : [];
  });
}
