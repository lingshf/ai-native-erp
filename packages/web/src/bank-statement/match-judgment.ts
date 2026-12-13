import { BANK_MATCH_WINDOW_DAYS } from "@erp/core/contracts/bank-matching";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { Reconciliation, StatementDetail } from "./bank-api.ts";
import type { BankText } from "./bank-labels.ts";

// FG26-B, C rules 30, 33: each sentence that carries a condition is decided in one place only.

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
  /** FG26-C §7 "Completed (invalidated matches)"; null where the status says it all. */
  readonly statusLabel: string | null;
  /** The sentence under the figures: null until they load. */
  readonly sentence: string | null;
  /** "N lines' matches have become invalid since completion: lines …"; null when none have. */
  readonly warning: string | null;
}

const zero = /^-?0(\.0+)?$/u;
type Judged = Pick<StatementDetail, "status" | "invalidatedLines">;
type Figures = Pick<Reconciliation, "difference" | "unmatchedLines">;

/** What the figures say: completable, the difference, or the ledger moved since completion. */
function figuresSentence(
  status: StatementDetail["status"],
  { difference, unmatchedLines }: Figures,
  t: BankText,
  language: Language,
): string {
  const amount = decimalText(difference, language);
  if (!zero.test(difference))
    return status === "completed"
      ? t("bankStatement.reconcile.ledgerChanged", { amount })
      : t("bankStatement.reconcile.differs", { amount });
  return status === "open" && unmatchedLines.length === 0
    ? t("bankStatement.reconcile.completable")
    : t("bankStatement.reconcile.balanced");
}

/**
 * §7: a completed statement is judged line by line on its valid matches, never by its difference,
 * which other ledger changes may cancel; the figures' sentence follows from the difference.
 */
export function reconcileStatus(
  { status, invalidatedLines }: Judged,
  figures: Figures | undefined,
  t: BankText,
  language: Language,
): ReconcileJudgment {
  const invalidated = status === "completed" && invalidatedLines.length > 0;
  const lines = invalidatedLines.join(language === "zh" ? "、" : ", ");
  return {
    statusLabel: invalidated ? t("bankStatement.status.completedInvalid") : null,
    sentence: figures ? figuresSentence(status, figures, t, language) : null,
    warning: invalidated
      ? t("bankStatement.reconcile.invalidated", { count: invalidatedLines.length, lines })
      : null,
  };
}
