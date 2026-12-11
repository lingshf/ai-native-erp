import {
  type RevenueObligationFigures,
  type RevenueRecognitionFigures,
  revenueRecognitionClaims,
} from "@erp/core/contracts/revenue-recognition";
import type { Language } from "../ui/labels.ts";
import { decimalText } from "../management/page-text.ts";
import type { RevenueText } from "./revenue-recognition-labels.ts";

type Shown = {
  result: RevenueRecognitionFigures;
  names: readonly string[];
  language: Language;
  t: RevenueText;
};

const cents = (amount: string) => BigInt(amount.replace(".", ""));

/** Share of the stand-alone total as a two-decimal percent, half up; display only (D1103). */
export function sharePercent(ssp: string, total: string): string {
  const bp = (cents(ssp) * 20_000n + cents(total)) / (2n * cents(total));
  return `${bp / 100n}.${`${bp % 100n}`.padStart(2, "0")}`;
}

/** The discount or premium sentence; none when the price equals the stand-alone total. */
function DiscountSentence({ result, language, t }: Omit<Shown, "names">) {
  const { pricing } = revenueRecognitionClaims(result);
  if (pricing === "none") return null;
  const amount = decimalText(result.discount.replace(/^-/u, ""), language);
  return <p>{t(`revenue.${pricing}`, { amount })}</p>;
}

/** One allocation row: name or number, price, share, allocation, method, progress, recognised. */
function AllocationRow({
  row,
  name,
  total,
  language,
  t,
}: {
  row: RevenueObligationFigures;
  name: string;
  total: string;
  language: Language;
  t: RevenueText;
}) {
  const amount = (value: string) => decimalText(value, language);
  const progress =
    row.method === "over"
      ? `${decimalText((row.progressBp / 100).toFixed(2), language)} %`
      : t(row.satisfied ? "revenue.done" : "revenue.notDone");
  return (
    <tr>
      <th scope="row">{name || t("revenue.obligation", { n: row.index })}</th>
      <td className="num">{amount(row.ssp)}</td>
      <td className="num">{sharePercent(row.ssp, total)} %</td>
      <td className="num">{amount(row.allocated)}</td>
      <td>{t(`revenue.method.${row.method}`)}</td>
      <td className="num">{progress}</td>
      <td className="num">{amount(row.recognised)}</td>
    </tr>
  );
}

const columns = ["ssp", "share", "allocated", "method", "progress", "recognised"] as const;
const numeric = new Set(["ssp", "share", "allocated", "progress", "recognised"]);

/** Steps 4 and 5 in one table; the totals row sums the price, 100 % and the recognised revenue. */
function AllocationTable({ result, names, language, t }: Shown) {
  const amount = (value: string) => decimalText(value, language);
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid revenue-table">
        <thead>
          <tr>
            <th scope="col">{t("revenue.column.obligation")}</th>
            {columns.map((column) => (
              <th key={column} scope="col" className={numeric.has(column) ? "num" : undefined}>
                {t(`revenue.column.${column}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {result.obligations.map((row, index) => (
            <AllocationRow
              key={row.index}
              row={row}
              name={names[index] ?? ""}
              total={result.sspTotal}
              language={language}
              t={t}
            />
          ))}
        </tbody>
        <tfoot>
          <tr className="revenue-total">
            <th scope="row">{t("revenue.total")}</th>
            <td className="num">{amount(result.sspTotal)}</td>
            <td className="num">100.00 %</td>
            <td className="num">{amount(result.transactionPrice)}</td>
            <td />
            <td />
            <td className="num">{amount(result.recognisedTotal)}</td>
          </tr>
        </tfoot>
      </table>
      <p className="revenue-note revenue-table-note">{t("revenue.shareNote")}</p>
    </div>
  );
}

type Unnamed = Omit<Shown, "names">;

/** The five steps in order, a sentence each; steps 4 and 5 share the allocation table. */
function Steps({ result, language, t }: Unnamed) {
  const amount = (value: string) => decimalText(value, language);
  const price = amount(result.transactionPrice);
  return (
    <ol className="revenue-steps">
      <li>
        <h4>{t("revenue.step1.title")}</h4>
        <p>{t("revenue.step1", { price, received: amount(result.received) })}</p>
      </li>
      <li>
        <h4>{t("revenue.step2.title")}</h4>
        <p>{t("revenue.step2", { count: result.obligations.length })}</p>
      </li>
      <li>
        <h4>{t("revenue.step3.title")}</h4>
        <p>{t("revenue.step3", { price, sspTotal: amount(result.sspTotal) })}</p>
        <DiscountSentence result={result} language={language} t={t} />
      </li>
      <li>
        <h4>{t("revenue.step4.title")}</h4>
        <p>{t("revenue.step4")}</p>
      </li>
      <li>
        <h4>{t("revenue.step5.title")}</h4>
        <p>{t("revenue.step5", { total: amount(result.recognisedTotal) })}</p>
      </li>
    </ol>
  );
}

/** Received less recognised, its reading under assumption S, and S itself, always beside it. */
function Gap({ result, language, t }: Unnamed) {
  const amount = (value: string) => decimalText(value, language);
  const params = { amount: amount(result.gap.replace(/^-/u, "")) };
  return (
    <section className="card revenue-gap" aria-labelledby="revenue-gap">
      <h4 id="revenue-gap">{t("revenue.gap.title")}</h4>
      <p className="num-line">
        {t("revenue.gap.formula", {
          received: amount(result.received),
          recognised: amount(result.recognisedTotal),
          gap: amount(result.gap),
        })}
      </p>
      <p>{t(`revenue.gap.${result.gapSide}`, params)}</p>
      <p className="revenue-assumption">{t("revenue.assumption")}</p>
      <p className="revenue-note">{t("revenue.outOfScope")}</p>
    </section>
  );
}

/** FAMA-41 (D1103): the five steps, the allocation table and the gap. */
export function RevenueRecognitionResult(props: Shown) {
  const unnamed: Unnamed = { result: props.result, language: props.language, t: props.t };
  return (
    <div className="revenue-results-body">
      <Steps {...unnamed} />
      <AllocationTable {...props} />
      <Gap {...unnamed} />
    </div>
  );
}
