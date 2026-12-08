import type { LeaseLiabilityFigures, LeaseScheduleRow } from "@erp/core/contracts/lease-liability";
import type { Language } from "../ui/labels.ts";
import { decimalText } from "../management/page-text.ts";
import { JournalPreview } from "./lease-liability-journal.tsx";
import type { LeaseLiabilityText } from "./lease-liability-labels.ts";

export type Shown = { language: Language; t: LeaseLiabilityText };
type Figures = Shown & { result: LeaseLiabilityFigures };

/** Liability = present value; right-of-use asset = liability + paid at commencement + IDC. */
function InitialMeasurement({
  result,
  initialDirectCosts,
  language,
  t,
}: Figures & { initialDirectCosts: string }) {
  const amount = (value: string) => decimalText(value, language);
  const rows = [
    ["leaseLiability", result.leaseLiability],
    ["paidAtCommencement", result.paidAtCommencement],
    ["initialDirectCosts", initialDirectCosts],
    ["rightOfUseAsset", result.rightOfUseAsset],
  ] as const;
  return (
    <section className="card lease-liability-stack" aria-labelledby="lease-liability-initial">
      <h4 id="lease-liability-initial">{t("leaseLiability.initial")}</h4>
      <dl className="lease-liability-summary">
        {rows.map(([key, value]) => (
          <div key={key} className={key === "rightOfUseAsset" ? "lease-liability-total" : ""}>
            <dt>{t(`leaseLiability.measure.${key}`)}</dt>
            <dd className="num">{amount(value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const columns = ["opening", "interest", "payment", "closing"] as const;

/** Every row of the schedule, or a sentence when no payment is left unpaid. */
function Schedule({ result, start, language, t }: Figures & { start: boolean }) {
  if (result.scheduleRows === 0)
    return (
      <p className="lease-liability-note" role="status">
        {t("leaseLiability.noUnpaid")}
      </p>
    );
  const cell = (row: LeaseScheduleRow, key: (typeof columns)[number]) =>
    decimalText(row[key], language);
  return (
    <div className="card grid-wrap scroll-hint lease-liability-schedule">
      <table className="grid lease-liability-table">
        <caption>{t("leaseLiability.scheduleTable")}</caption>
        <thead>
          <tr>
            <th scope="col">
              {t(start ? "leaseLiability.column.periodStart" : "leaseLiability.column.period")}
            </th>
            {columns.map((key) => (
              <th key={key} scope="col" className="num">
                {t(`leaseLiability.column.${key}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {result.schedule.map((row) => (
            <tr key={row.period}>
              <th scope="row">{row.period}</th>
              {columns.map((key) => (
                <td key={key} className="num">
                  {cell(row, key)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="lease-liability-note">{t("leaseLiability.scheduleNote")}</p>
    </div>
  );
}

const principles = ["OnBalance", "Interest", "Timing", "Anchor", "Scope"] as const;

/**
 * FAMA-32 (D1047): the initial measurement, the schedule, the total interest and the journal
 * preview; teaching mode adds the principles.
 */
export function LeaseLiabilityResult({
  result,
  timing,
  initialDirectCosts,
  teaching,
  ...shown
}: Figures & { timing: string; initialDirectCosts: string; teaching: boolean }) {
  const { t, language } = shown;
  return (
    <>
      <InitialMeasurement result={result} initialDirectCosts={initialDirectCosts} {...shown} />
      <Schedule result={result} start={timing === "start"} {...shown} />
      <dl className="lease-liability-summary">
        <div>
          <dt>{t("leaseLiability.totalInterest")}</dt>
          <dd className="num">{decimalText(result.totalInterest, language)}</dd>
        </div>
      </dl>
      <JournalPreview entries={result.entries} {...shown} />
      {teaching && (
        <section
          className="card lease-liability-stack"
          aria-labelledby="lease-liability-principles"
        >
          <h4 id="lease-liability-principles">{t("leaseLiability.principlesTitle")}</h4>
          {principles.map((key) => (
            <p key={key}>{t(`leaseLiability.principles${key}`)}</p>
          ))}
        </section>
      )}
    </>
  );
}
