import { type CompanyMoney, useCurrencyReads } from "../trade-money.ts";
import type { FxRevaluationText } from "../ui/fx-revaluation-labels.ts";
import type { Line } from "./revaluation-api.ts";

/** How the page writes amounts: FX-08a's trade money (accounting, or with the code). */
export type Money = { amount: CompanyMoney; accountingCurrency: string };

const rateOf = ({ rateE8, factor }: Line) =>
  `${(rateE8 / 1e8).toFixed(8)}${factor === 1 ? "" : ` / ${factor}`}`;

/** The revalued objects (preview or a run's lines): §11.2 columns, amounts right-aligned. */
export function LineTable({
  t,
  company,
  money,
  lines,
  caption,
}: {
  t: FxRevaluationText;
  company: string;
  money: Money;
  lines: readonly Line[];
  caption: string;
}) {
  useCurrencyReads(
    { code: company, currency: money.accountingCurrency },
    lines.map((line) => line.currency),
  );
  return (
    <div className="grid-wrap">
      <table className="grid" aria-label={caption}>
        <thead>
          <tr>
            <th scope="col">{t("fx.preview.object")}</th>
            <th scope="col">{t("fx.currency")}</th>
            <th scope="col">{t("fx.preview.balance")}</th>
            <th scope="col">{t("fx.rateType.closing")}</th>
            <th scope="col">{t("fx.preview.target")}</th>
            <th scope="col">{t("fx.preview.current")}</th>
            <th scope="col">{t("fx.preview.delta")}</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => (
            <tr key={`${line.objectKind}:${line.objectId}`}>
              <td>{line.objectId}</td>
              <td>{line.currency}</td>
              <td className="num">{money.amount(line.balanceTxnMinor, line.currency)}</td>
              <td className="num">{rateOf(line)}</td>
              <td className="num">{money.amount(line.targetAccMinor)}</td>
              <td className="num">{money.amount(line.beforeAccMinor)}</td>
              <td className="num">{money.amount(line.deltaAccMinor)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
