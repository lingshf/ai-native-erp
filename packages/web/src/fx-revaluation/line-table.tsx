import { useQueries } from "@tanstack/react-query";
import type { Language } from "../ui/index.ts";
import type { FxRevaluationText } from "../ui/fx-revaluation-labels.ts";
import { formatMinor } from "../reports-data.ts";
import { currencyKey, fetchCurrency } from "../fx/fx-api.ts";
import type { Line } from "./revaluation-api.ts";

/** How the page writes amounts: accounting minor units at the company scale. */
export type Money = { language: Language; accounting: (minor: number) => string };

/** Each source currency's decimals, read once a session under the rates page's by-code key. */
function useScales(company: string, lines: readonly Line[]) {
  const codes = [...new Set(lines.map((line) => line.currency))];
  const reads = useQueries({
    queries: codes.map((code) => ({
      queryKey: currencyKey(company, code),
      queryFn: ({ signal }: { signal: AbortSignal }) => fetchCurrency(company, code, signal),
      staleTime: Number.POSITIVE_INFINITY,
    })),
  });
  return new Map(codes.map((code, index) => [code, reads[index]?.data?.scale]));
}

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
  const scales = useScales(company, lines);
  const source = (line: Line) => {
    const scale = scales.get(line.currency);
    const amount =
      scale === undefined ? "…" : formatMinor(line.balanceTxnMinor, money.language, scale);
    return `${amount} ${line.currency}`;
  };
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
              <td className="num">{source(line)}</td>
              <td className="num">{rateOf(line)}</td>
              <td className="num">{money.accounting(line.targetAccMinor)}</td>
              <td className="num">{money.accounting(line.beforeAccMinor)}</td>
              <td className="num">{money.accounting(line.deltaAccMinor)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
