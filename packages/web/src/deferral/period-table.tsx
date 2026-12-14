import type {
  DeferralPeriodView,
  DeferralScheduleDetail,
} from "@erp/core/contracts/deferral-schedule";
import type { Language } from "../ui/labels.ts";
import { minorText } from "./deferral-api.ts";
import type { DeferralText } from "./deferral-labels.ts";
import { PeriodState } from "./deferral-shared.tsx";
import type { PeriodTarget } from "./period-dialog.tsx";

type Props = {
  schedule: DeferralScheduleDetail;
  t: DeferralText;
  language: Language;
  onAction: (target: PeriodTarget) => void;
};
const unpostable = new Set(["notDue", "periodNotOpen"]);

/** §7: only the latest standing posting can be reversed. */
const latestPosted = (periods: readonly DeferralPeriodView[]) =>
  periods.findLast((period) => period.state === "posted")?.period ?? null;

/** [Post] sits on the next period only; it is disabled while that period cannot post. */
function PostButton({
  row,
  schedule,
  t,
  onAction,
}: Omit<Props, "language"> & { row: DeferralPeriodView }) {
  if (row.period !== schedule.nextPeriod) return null;
  const blocked = schedule.sourceStatus === "reversed" || unpostable.has(row.state);
  return (
    <button
      type="button"
      className="btn btn-primary"
      disabled={blocked}
      onClick={() => onAction({ period: row.period, action: "post" })}
    >
      {t("deferral.post")}
    </button>
  );
}

/** §9 / §11: every period with its amount, its state (icon and words) and the actions it allows. */
export function PeriodTable({ schedule, t, language, onAction }: Props) {
  const daily = schedule.method === "daily";
  const reversible = latestPosted(schedule.periods);
  return (
    <div className="grid-wrap">
      <table className="grid" aria-label={t("deferral.periods")}>
        <thead>
          <tr>
            <th scope="col">{t("deferral.column.period")}</th>
            {daily && <th scope="col">{t("deferral.column.days")}</th>}
            <th scope="col">{t("deferral.column.amount")}</th>
            <th scope="col">{t("deferral.column.state")}</th>
            <th scope="col">{t("deferral.column.actions")}</th>
          </tr>
        </thead>
        <tbody>
          {schedule.periods.map((row) => (
            <tr key={row.period}>
              <th scope="row">{row.period}</th>
              {daily && <td className="num">{row.days}</td>}
              <td className="num">{minorText(row.amountMinor, language)}</td>
              <td>
                <PeriodState state={row.state} t={t} />
              </td>
              <td>
                <PostButton row={row} schedule={schedule} t={t} onAction={onAction} />
                {row.period === reversible && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => onAction({ period: row.period, action: "reverse" })}
                  >
                    {t("deferral.reverse")}
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
