import type {
  FairValueInvestmentFigures,
  FairValueRow,
  FvociEquityColumn,
  FvtplColumn,
} from "@erp/core/contracts/fair-value-investment";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { FairValueInvestmentJournal } from "./fair-value-investment-journal.tsx";
import type {
  FairValueInvestmentKey,
  FairValueInvestmentText,
} from "./fair-value-investment-labels.ts";

export type Shown = { language: Language; t: FairValueInvestmentText };
type Figures = Shown & { result: FairValueInvestmentFigures };

/** Terms and their right-aligned values. */
function SummaryList({ rows }: { rows: readonly (readonly [term: string, value: string])[] }) {
  return (
    <dl className="fair-value-investment-summary">
      {rows.map(([term, value]) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd className="num">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

type Stage = "initial" | "change" | "dividends" | "disposal" | "total";
/** The same five row headings in both columns, so one row is one question answered two ways. */
const fvtplStages: readonly (readonly [Stage, readonly (keyof FvtplColumn)[]])[] = [
  ["initial", ["initialAmount", "transactionCostExpense"]],
  ["change", ["fairValueChangeTotal"]],
  ["dividends", ["dividendIncome"]],
  ["disposal", ["disposalGain"]],
  ["total", ["investmentIncomeTotal", "profitOrLoss"]],
];
const fvociStages: readonly (readonly [Stage, readonly (keyof FvociEquityColumn)[]])[] = [
  ["initial", ["initialAmount"]],
  ["change", ["ociTotal"]],
  ["dividends", ["dividendIncome"]],
  ["disposal", ["disposalDifference", "ociTransferred"]],
  ["total", ["retainedEarnings", "profitOrLoss"]],
];

/** One classification's figures under the shared stage headings, with where each amount goes. */
function Column<Key extends string>({
  kind,
  column,
  stages,
  language,
  t,
}: Shown & {
  kind: "fvtpl" | "fvoci";
  column: Readonly<Record<Key, string>>;
  stages: readonly (readonly [Stage, readonly Key[]])[];
}) {
  const id = `fair-value-investment-${kind}`;
  return (
    <section className="card fair-value-investment-stack" aria-labelledby={id}>
      <h4 id={id}>{t(`fairValueInvestment.${kind}Title`)}</h4>
      {stages.map(([stage, keys]) => (
        <div key={stage} className="fair-value-investment-stage">
          <h5>{t(`fairValueInvestment.stage.${stage}`)}</h5>
          <SummaryList
            rows={keys.map(
              (key) =>
                [
                  t(`fairValueInvestment.${kind}.${key}` as FairValueInvestmentKey),
                  decimalText(column[key], language),
                ] as const,
            )}
          />
        </div>
      ))}
    </section>
  );
}

const scheduleColumns = ["fairValue", "fvtplChange", "fvociChange", "accumulatedOci"] as const;

/** Periods 1..m: the fair value, each column's change and FVOCI's accumulated OCI. */
function Schedule({ result, language, t }: Figures) {
  const cell = (row: FairValueRow, key: (typeof scheduleColumns)[number]) =>
    decimalText(row[key], language);
  return (
    <div className="card grid-wrap scroll-hint fair-value-investment-schedule">
      <table className="grid fair-value-investment-table">
        <caption>{t("fairValueInvestment.scheduleTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("fairValueInvestment.column.period")}</th>
            {scheduleColumns.map((key) => (
              <th key={key} scope="col" className="num">
                {t(`fairValueInvestment.column.${key}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {result.schedule.map((row) => (
            <tr key={row.period}>
              <th scope="row">{row.period}</th>
              {scheduleColumns.map((key) => (
                <td key={key} className="num">
                  {cell(row, key)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="fair-value-investment-note">{t("fairValueInvestment.scheduleNote")}</p>
    </div>
  );
}

const principles = ["Designation", "Impairment", "DebtContrast"] as const;

/**
 * FAMA-35 (D1068): FVTPL left, FVOCI equity right → the difference → periods 1..m → both journal
 * previews; teaching mode adds the principles.
 */
export function FairValueInvestmentResult({
  result,
  teaching,
  ...shown
}: Figures & { teaching: boolean }) {
  const { t, language } = shown;
  return (
    <>
      <div className="fair-value-investment-columns">
        <Column kind="fvtpl" column={result.fvtpl} stages={fvtplStages} {...shown} />
        <Column kind="fvoci" column={result.fvoci} stages={fvociStages} {...shown} />
      </div>
      <section
        className="card fair-value-investment-stack"
        aria-label={t("fairValueInvestment.difference")}
      >
        <SummaryList
          rows={[
            [
              t("fairValueInvestment.difference"),
              decimalText(result.profitOrLossDifference, language),
            ],
          ]}
        />
        <p className="fair-value-investment-note">{t("fairValueInvestment.differenceNote")}</p>
      </section>
      {result.schedule.length > 0 && <Schedule result={result} {...shown} />}
      <FairValueInvestmentJournal
        fvtplEntries={result.fvtplEntries}
        fvociEntries={result.fvociEntries}
        {...shown}
      />
      {teaching && (
        <section
          className="card fair-value-investment-stack"
          aria-labelledby="fair-value-investment-principles"
        >
          <h4 id="fair-value-investment-principles">{t("fairValueInvestment.principlesTitle")}</h4>
          {principles.map((key) => (
            <p key={key}>{t(`fairValueInvestment.principles${key}`)}</p>
          ))}
        </section>
      )}
    </>
  );
}
