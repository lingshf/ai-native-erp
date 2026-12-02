import type { MasterDataRepository } from "../master-data.ts";
import { readBudgetActual, type BudgetActualLine } from "../management-accounting/budget-actual.ts";
import type { AiInterpretRequest } from "./index.ts";

/**
 * FAMA-08 `budget` (AI epic §2.1 FAMA-08 row, D861): the only keys sent for this scope. One row per
 * account with the saved budget (never the editor's unsaved values, F17), the month's actual,
 * and the rate (null when the budget is 0).
 */
export interface BudgetContext {
  readonly scope: "budget";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly rows: readonly Pick<
    BudgetActualLine,
    "code" | "name" | "budget" | "actual" | "variance" | "rate" | "verdict"
  >[];
}

export async function readBudgetContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<BudgetContext> {
  const { rows } = await readBudgetActual(repo, input.company, input.month);
  return {
    scope: "budget",
    teaching: input.teaching,
    language: input.language,
    rows: rows.map(({ code, name, budget, actual, variance, rate, verdict }) => ({
      code,
      name,
      budget,
      actual,
      variance,
      rate,
      verdict,
    })),
  };
}
