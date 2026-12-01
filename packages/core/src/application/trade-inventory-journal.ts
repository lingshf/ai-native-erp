import type {
  DimensionMap,
  TradeAccountRole,
  TradeInventoryIssueLine,
  TradeInventoryPlan,
} from "@erp/core/domain";

/**
 * One cost-of-sales journal amount. `index` is the first invoice line of its group: the line
 * whose dimensions the journal line carries (every line of the group has the same ones).
 */
export interface InventoryPosting {
  readonly index: number;
  readonly account: string;
  readonly side: "debit" | "credit";
  readonly minor: number;
}

/** Names the dimension inputs of an invoice line; lines with equal names post together. */
export type DimensionGroup = (index: number) => string;

interface Amount {
  readonly index: number;
  readonly account: string;
  readonly minor: number;
}

const issueLines = (plan: TradeInventoryPlan): TradeInventoryIssueLine[] =>
  plan.lines.flatMap((line) => (line.kind === "issue" ? [line] : []));

/**
 * D662: cost of sales is debited and inventory credited once per account and dimension group of
 * the invoice, not per line or layer, so a 100-line sale stays inside the journal line limit.
 * Debits come first, then credits, each in order of first appearance; the layer detail stays in
 * the inventory consumptions (D655 accounts are kept because the account is part of the key).
 */
export function inventoryIssuePostings(
  plan: TradeInventoryPlan,
  group: DimensionGroup,
): InventoryPosting[] {
  const lines = issueLines(plan);
  const debits = lines.map((line) => ({
    index: line.lineNo - 1,
    account: line.cogsAccount,
    minor: line.cost,
  }));
  const credits = lines.flatMap((line) =>
    line.consumptions.map((taken) => ({
      index: line.lineNo - 1,
      account: taken.inventoryAccount,
      minor: taken.cost,
    })),
  );
  return [
    ...summed(debits, group).map((amount) => ({ ...amount, side: "debit" as const })),
    ...summed(credits, group).map((amount) => ({ ...amount, side: "credit" as const })),
  ];
}

/** Adds the amounts of one account and dimension group, keeping the first line's index. */
function summed(amounts: readonly Amount[], group: DimensionGroup): Amount[] {
  const totals = new Map<string, Amount>();
  for (const amount of amounts) {
    const key = JSON.stringify([amount.account, group(amount.index)]);
    const total = totals.get(key);
    totals.set(key, total ? { ...total, minor: total.minor + amount.minor } : amount);
  }
  return [...totals.values()];
}

/** One return amount on the credit note (§15.6): positive debits, negative credits. */
export interface InventoryReturnAmount {
  readonly account: string;
  readonly role: "inventoryAccount" | "cogsAccount";
  readonly dimensions: DimensionMap;
  readonly minor: number;
}

/**
 * D662 for returns (D703): one journal line per account and dimensions of the credit note, in
 * order of first appearance; groups that net to zero are not written (D648).
 */
export function inventoryReturnPostings(
  amounts: readonly InventoryReturnAmount[],
): InventoryReturnAmount[] {
  const totals = new Map<string, InventoryReturnAmount>();
  for (const amount of amounts) {
    const dimensions = Object.entries(amount.dimensions).sort(([a], [b]) => (a < b ? -1 : 1));
    const key = JSON.stringify([amount.account, amount.role, dimensions]);
    const total = totals.get(key);
    totals.set(key, total ? { ...total, minor: total.minor + amount.minor } : amount);
  }
  return [...totals.values()].filter((total) => total.minor !== 0);
}

/** The accounts an issue posts to, re-checked at the invoice date like the line accounts. */
export function inventoryIssueAccountUses(
  plan: TradeInventoryPlan,
): { code: string; role: TradeAccountRole; path: string }[] {
  return inventoryIssuePostings(plan, () => "").map(({ index, account, side }) => ({
    code: account,
    role: side === "debit" ? "cogsAccount" : "inventoryAccount",
    path: `lines.${index}.product`,
  }));
}
