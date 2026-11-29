import type {
  TradeAccountRole,
  TradeInventoryIssueLine,
  TradeInventoryPlan,
} from "@erp/core/domain";

/** One cost-of-sales journal amount and the invoice line whose dimensions it carries. */
export interface InventoryPosting {
  readonly index: number;
  readonly account: string;
  readonly side: "debit" | "credit";
  readonly minor: number;
}

const issueLines = (plan: TradeInventoryPlan): TradeInventoryIssueLine[] =>
  plan.lines.flatMap((line) => (line.kind === "issue" ? [line] : []));

/** D648/D655: per issue line, debit cost of sales, then credit each consumed layer's account. */
export function inventoryIssuePostings(plan: TradeInventoryPlan): InventoryPosting[] {
  return issueLines(plan).flatMap((line) => {
    const index = line.lineNo - 1;
    const credits = new Map<string, number>();
    for (const taken of line.consumptions)
      credits.set(taken.inventoryAccount, (credits.get(taken.inventoryAccount) ?? 0) + taken.cost);
    return [
      { index, account: line.cogsAccount, side: "debit" as const, minor: line.cost },
      ...[...credits].map(([account, minor]) => ({
        index,
        account,
        side: "credit" as const,
        minor,
      })),
    ];
  });
}

/** The accounts an issue posts to, re-checked at the invoice date like the line accounts. */
export function inventoryIssueAccountUses(
  plan: TradeInventoryPlan,
): { code: string; role: TradeAccountRole; path: string }[] {
  return inventoryIssuePostings(plan).map(({ index, account, side }) => ({
    code: account,
    role: side === "debit" ? "cogsAccount" : "inventoryAccount",
    path: `lines.${index}.product`,
  }));
}
