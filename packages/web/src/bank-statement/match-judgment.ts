import { BANK_MATCH_WINDOW_DAYS } from "@erp/core/contracts/bank-matching";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { Reconciliation } from "./bank-api.ts";
import type { BankText } from "./bank-labels.ts";

// FG26-B rules 30, 33: each sentence that carries a condition is decided in one place only.

export interface GapJudgment {
  /** Beyond the auto-match window: the match needs [Confirm cross-period match]. */
  readonly crossPeriod: boolean;
  readonly text: string;
  /** The warning above the tick box; null within the window. */
  readonly warning: string | null;
}

/** "N days apart", with "(more than 3)" and the warning exactly when the match needs confirming. */
export function dateGap(dayGap: number, t: BankText): GapJudgment {
  const window = BANK_MATCH_WINDOW_DAYS;
  if (dayGap <= window)
    return {
      crossPeriod: false,
      text: t("bankStatement.match.gap", { days: dayGap }),
      warning: null,
    };
  return {
    crossPeriod: true,
    text: t("bankStatement.match.gapOver", { days: dayGap, window }),
    warning: t("bankStatement.match.crossPeriodWarning", { window }),
  };
}

export interface ReconcileJudgment {
  readonly balanced: boolean;
  readonly text: string;
}

const zero = /^-?0(\.0+)?$/u;

/** "The difference is 0", else "Difference X" with what does not add up. */
export function reconcileStatus(
  { difference }: Pick<Reconciliation, "difference">,
  t: BankText,
  language: Language,
): ReconcileJudgment {
  const balanced = zero.test(difference);
  return balanced
    ? { balanced, text: t("bankStatement.reconcile.balanced") }
    : {
        balanced,
        text: t("bankStatement.reconcile.differs", {
          amount: decimalText(difference, language),
        }),
      };
}
