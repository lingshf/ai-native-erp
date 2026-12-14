import type { DeferralComparison } from "@erp/core/contracts/deferral-schedule";
import type { Language } from "../ui/labels.ts";
import { minorText } from "./deferral-api.ts";
import type { DeferralText } from "./deferral-labels.ts";

type Props = {
  periods: readonly { period: string }[];
  comparison: DeferralComparison;
  t: DeferralText;
  language: Language;
  teaching: boolean;
};

/**
 * §11 teaching (AC11): the same total split monthly-even and by days, period by period, with the
 * largest-remainder rounding rule. Shown only while teaching is on.
 */
export function MethodComparison({ periods, comparison, t, language, teaching }: Props) {
  if (!teaching) return null;
  return (
    <section className="deferral-comparison" aria-labelledby="deferral-comparison">
      <h3 id="deferral-comparison">{t("deferral.comparison.title")}</h3>
      <div className="grid-wrap">
        <table className="grid" aria-labelledby="deferral-comparison">
          <thead>
            <tr>
              <th scope="col">{t("deferral.column.period")}</th>
              <th scope="col">{t("deferral.method.monthly")}</th>
              <th scope="col">{t("deferral.method.daily")}</th>
            </tr>
          </thead>
          <tbody>
            {periods.map(({ period }, index) => (
              <tr key={period}>
                <th scope="row">{period}</th>
                <td className="num">{minorText(comparison.monthly[index] ?? 0, language)}</td>
                <td className="num">{minorText(comparison.daily[index] ?? 0, language)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>{t("deferral.comparison.note")}</p>
    </section>
  );
}
