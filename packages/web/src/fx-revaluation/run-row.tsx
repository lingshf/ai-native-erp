import type { FxRevaluationText } from "../ui/fx-revaluation-labels.ts";
import type { Money } from "./line-table.tsx";
import type { Run } from "./revaluation-api.ts";

export const cancelId = (runId: string) => `fxr-cancel-${runId}`;

/** D821 11: cancelled, a cancel run (naming what it reverses) or in effect. */
function statusOf(t: FxRevaluationText, run: Run) {
  if (run.cancelledBy) return t("fx.status.cancelled");
  if (run.cancels) return t("fx.status.cancelRun", { runId: run.cancels });
  return t("fx.status.active");
}

/** D828: the posted gain less loss; a cancel run's totals are its target's, negated. */
function DeltaTotal({ t, money, run }: { t: FxRevaluationText; money: Money; run: Run }) {
  const detail = { gain: money.amount(run.gainMinor), loss: money.amount(run.lossMinor) };
  return (
    <td className="num" title={t("fx.deltaTotal.detail", detail)}>
      {money.amount(run.gainMinor - run.lossMinor)}
    </td>
  );
}

export function RunRow({
  t,
  money,
  run,
  onLines,
  onCancel,
}: {
  t: FxRevaluationText;
  money: Money;
  run: Run;
  onLines: () => void;
  onCancel: () => void;
}) {
  const active = !run.cancelledBy && !run.cancels;
  return (
    <tr>
      <td>{t(`fx.scope.${run.scope}`)}</td>
      <td>{run.revaluationDate}</td>
      <td>{run.accountingDate}</td>
      <td>{statusOf(t, run)}</td>
      <td className="num">{run.objectCount}</td>
      <DeltaTotal t={t} money={money} run={run} />
      <td>{run.journalIds.join(", ")}</td>
      <td>
        <button type="button" className="btn btn-secondary" onClick={onLines}>
          {t("fx.lines")}
        </button>{" "}
        {active && (
          <button
            id={cancelId(run.runId)}
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
          >
            {t("fx.cancel")}
          </button>
        )}
      </td>
    </tr>
  );
}
