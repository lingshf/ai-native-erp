import type { BudgetDraftContext } from "@erp/core/application";
import { reportGroups } from "@erp/core/domain";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

/**
 * FAMA-08 (D861, MA-4): the only budget-draft sentence the demo adapter accepts. Revenue is the
 * previous month × 1.10 and expense × 1.00, rounded half-up at each amount's own decimal places.
 */
export const demoBudgetDraftMatch = /^\s*按上月实际，收入增长 10%，费用持平[。.！!]?\s*$/u;
const revenueGroups: readonly string[] = reportGroups.REVENUE;

function scaled(net: string, percent: bigint): string {
  const negative = net.startsWith("-");
  const [whole = "0", fraction = ""] = net.slice(negative ? 1 : 0).split(".");
  const minor = (BigInt(`${whole}${fraction}`) * percent + 50n) / 100n;
  const digits = minor.toString().padStart(fraction.length + 1, "0");
  const cut = digits.length - fraction.length;
  const tail = fraction.length ? `.${digits.slice(cut)}` : "";
  return `${negative && minor > 0n ? "-" : ""}${digits.slice(0, cut)}${tail}`;
}

/** The model reply for `budget-draft`; `unsupported` is the demo's usual list of examples. */
export function demoBudgetDraftAnswer(
  prompt: string,
  context: BudgetDraftContext,
  unsupported: string,
): string {
  if (!demoBudgetDraftMatch.test(prompt))
    return JSON.stringify({ kind: "unsupported", reason: unsupported });
  const rows = context.accounts.map((account) => ({
    account: account.code,
    amount: scaled(account.previousNet, revenueGroups.includes(account.reportGroup) ? 110n : 100n),
  }));
  return JSON.stringify({
    kind: "budget",
    rows,
    explanation: "演示候选：收入类按上月实际增长 10%，费用类与上月实际持平，金额四舍五入。",
  });
}
