import type { CashForecastResultDto } from "@erp/core/contracts/cash-forecast";
import { formatMinor } from "../reports-data.ts";
import type { Language } from "../ui/labels.ts";
import type { CashForecastText } from "./cash-forecast-labels.ts";

type Money = (minor: number) => string;
type Props = { result: CashForecastResultDto; money: Money; t: CashForecastText };

export const moneyIn =
  (language: Language, scale: number): Money =>
  (minor) =>
    formatMinor(minor, language, scale);

/** A balance; below zero it is emphasised and says so in words, not by colour alone. */
function Balance({ minor, money, t }: { minor: number; money: Money; t: CashForecastText }) {
  if (minor >= 0) return <>{money(minor)}</>;
  return (
    <span className="cf-below">
      {money(minor)} <span className="cf-below-text">{t("cf.belowZero")}</span>
    </span>
  );
}

const isEmpty = ({ weeks, unscheduled, excluded, beyond }: CashForecastResultDto) =>
  [...weeks, unscheduled, excluded, beyond].every((row) => row.inflow === 0 && row.outflow === 0);

/** The three claim sentences, read only from `result.claims` (one judge, D1185). */
function Claims({ result, money, t }: Props) {
  const { gap, lowest, omitted } = result.claims;
  return (
    <div className="cf-claims">
      <p>
        {gap.kind === "some"
          ? t("cf.gap.some", { week: gap.firstWeek, balance: money(gap.balance), count: gap.weeks })
          : t("cf.gap.none", { week: lowest.week, balance: money(lowest.balance) })}
      </p>
      <p>{t("cf.lowest", { week: lowest.week, balance: money(lowest.balance) })}</p>
      {omitted === "some" && <p>{t("cf.omitted")}</p>}
    </div>
  );
}

function WeeksTable({ result, money, t }: Props) {
  return (
    <div className="grid-wrap scroll-hint">
      <table className="cf-table">
        <caption>{t("cf.weeksTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("cf.col.week")}</th>
            <th scope="col">{t("cf.col.dates")}</th>
            <th scope="col">{t("cf.col.inflow")}</th>
            <th scope="col">{t("cf.col.outflow")}</th>
            <th scope="col">{t("cf.col.net")}</th>
            <th scope="col">{t("cf.col.balance")}</th>
          </tr>
        </thead>
        <tbody>
          {result.weeks.map((week) => (
            <tr key={week.week} className={week.balance < 0 ? "cf-gap" : undefined}>
              <th scope="row">{t("cf.week", { n: week.week })}</th>
              <td>{`${week.from} – ${week.to}`}</td>
              <td className="num">{money(week.inflow)}</td>
              <td className="num">{money(week.outflow)}</td>
              <td className="num">{money(week.net)}</td>
              <td className="num">
                <Balance minor={week.balance} money={money} t={t} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const outsideRows = [
  ["cf.unscheduled", "unscheduled"],
  ["cf.excluded", "excluded"],
  ["cf.beyond", "beyond"],
] as const;

/** Unscheduled, overdue left out and beyond the horizon: amounts in no week, always shown. */
function OutsideTable({ result, money, t }: Props) {
  return (
    <div className="grid-wrap scroll-hint">
      <table className="cf-table">
        <caption>{t("cf.outsideTable")}</caption>
        <thead>
          <tr>
            <td />
            <th scope="col">{t("cf.col.inflow")}</th>
            <th scope="col">{t("cf.col.outflow")}</th>
          </tr>
        </thead>
        <tbody>
          {outsideRows.map(([label, field]) => (
            <tr key={field}>
              <th scope="row">{t(label)}</th>
              <td className="num">{money(result[field].inflow)}</td>
              <td className="num">{money(result[field].outflow)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The committed, current forecast: opening cash, claims, the weeks and the outside rows. */
export function CashForecastTables({ result, money, t }: Props) {
  return (
    <div className="cf-body">
      <p className="cf-note">{t("cf.cutoff", { cutoff: result.cutoff })}</p>
      {isEmpty(result) && <p className="cf-empty">{t("cf.empty")}</p>}
      <p className="cf-opening">
        <span>{t("cf.opening")}</span> <Balance minor={result.opening} money={money} t={t} />
      </p>
      <Claims result={result} money={money} t={t} />
      <WeeksTable result={result} money={money} t={t} />
      <OutsideTable result={result} money={money} t={t} />
      <p className="cf-note">{t("cf.fx")}</p>
    </div>
  );
}
