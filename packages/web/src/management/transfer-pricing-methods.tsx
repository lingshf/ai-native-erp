import {
  type ProfitTone,
  type TransferMethodFigures,
  type TransferPricingMethod,
  type TransferSideTones,
  transferPricingClaims,
  transferPricingMethods,
} from "@erp/core/contracts/transfer-pricing";
import type { TransferPricingKey, TransferPricingText } from "./transfer-pricing-labels.ts";
import type { Shown } from "./transfer-pricing-range.tsx";
import {
  type Bound,
  changeCell,
  changeWord,
  comparison,
  money,
} from "./transfer-pricing-wording.ts";
import type { Comparisons, Versus } from "./use-transfer-pricing.ts";

type Props = Shown & { comparisons: Comparisons };
type Side = "seller" | "buyer";
const bounds: Record<Side, Bound> = { seller: "minimum", buyer: "maximum" };

type Words = readonly [yes: TransferPricingKey, no: TransferPricingKey];
const acceptWords: Words = ["transfer.accept", "transfer.reject"];
const transferWords: Words = ["transfer.transfers", "transfer.noTransfer"];

/** A verdict as an icon and a word, never colour alone. */
function Verdict({ yes, word, t }: { yes: boolean; word: Words; t: TransferPricingText }) {
  return (
    <span className={yes ? "transfer-yes" : "transfer-no"}>
      <span aria-hidden="true">{yes ? "✓ " : "✗ "}</span>
      {t(yes ? word[0] : word[1])}
    </span>
  );
}

/** One side's decision: the price against its bound by the exact comparison, then the verdict. */
function SideCell({
  side,
  method,
  versus,
  ...shown
}: Props & { side: Side; method: TransferMethodFigures; versus: Versus }) {
  const { result, language, t } = shown;
  const bound = bounds[side];
  const limit = bound === "minimum" ? result.range.minimumPrice : result.range.maximumPrice;
  const accepts = side === "seller" ? method.sellerAccepts : method.buyerAccepts;
  const basis = comparison(t, language, {
    price: method.price,
    limit,
    bound,
    versus: versus[bound],
  });
  return (
    <td>
      {basis}
      {t("transfer.then")}
      <Verdict yes={accepts} word={acceptWords} t={t} />
    </td>
  );
}

/** The outcome: transfer or not, and goal incongruence when the method's flag says so. */
function Outcome({ method, t }: { method: TransferMethodFigures; t: TransferPricingText }) {
  return (
    <td>
      <Verdict yes={method.transfers} word={transferWords} t={t} />
      {method.goalConflict && (
        <span className="transfer-flag">
          {" "}
          <span aria-hidden="true">⚠ </span>
          {t("transfer.conflict")}
        </span>
      )}
    </td>
  );
}

function MethodRow({ name, ...props }: Props & { name: TransferPricingMethod }) {
  const { result, comparisons, language, t } = props;
  const method = result[name];
  const versus = comparisons[name];
  const tones = transferPricingClaims(result)[name];
  const heading = <th scope="row">{t(`transfer.method.${name}`)}</th>;
  if (!method || !versus || !tones)
    return (
      <tr>
        {heading}
        <td colSpan={6}>{t("transfer.noNegotiated")}</td>
      </tr>
    );
  return (
    <tr>
      {heading}
      <td className="num">{money(method.price, language)}</td>
      <td className="num">{changeCell(t, language, method.sellerGain, tones.seller)}</td>
      <td className="num">{changeCell(t, language, method.buyerGain, tones.buyer)}</td>
      <SideCell {...props} side="seller" method={method} versus={versus} />
      <SideCell {...props} side="buyer" method={method} versus={versus} />
      <Outcome method={method} t={t} />
    </tr>
  );
}

const columns = ["price", "sellerGain", "buyerGain", "seller", "buyer", "outcome"] as const;

/** The table, rows in D1017's fixed order; at 390 px it scrolls in its own frame, method column held. */
function MethodsTable(props: Props) {
  const { t } = props;
  return (
    <div className="card grid-wrap scroll-hint transfer-figures">
      <table className="grid transfer-table">
        <caption>{t("transfer.table")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("transfer.column.method")}</th>
            {columns.map((key) => (
              <th key={key} scope="col">
                {t(`transfer.column.${key}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {transferPricingMethods.map((name) => (
            <MethodRow key={name} name={name} {...props} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

type Conflict = {
  name: TransferPricingMethod;
  method: TransferMethodFigures;
  tones: TransferSideTones;
  company: ProfitTone;
};

/** A conflict: the company would gain, but the side that refuses would lose at this price. */
function ConflictNote({ name, method, tones, company, result, language, t }: Shown & Conflict) {
  const side: Side = method.sellerAccepts ? "buyer" : "seller";
  const gain = side === "seller" ? method.sellerGain : method.buyerGain;
  return (
    <p className="transfer-conflict">
      <strong>
        <span aria-hidden="true">⚠ </span>
        {t("transfer.conflict")}
      </strong>
      {t("transfer.conflictText", {
        company: changeWord(t, language, result.range.companyGain, company),
        method: t(`transfer.method.${name}`),
        price: money(method.price, language),
        side: t(`transfer.side.${side}`),
        change: changeWord(t, language, gain, tones[side]),
      })}
    </p>
  );
}

/** FAMA-27 (D1017): the three prices side by side, then a note under each one in conflict. */
export function TransferPricingMethods(props: Props) {
  const { result } = props;
  const claims = transferPricingClaims(result);
  return (
    <>
      <MethodsTable {...props} />
      {transferPricingMethods.map((name) => {
        const method = result[name];
        const tones = claims[name];
        return method?.goalConflict && tones ? (
          <ConflictNote
            key={name}
            name={name}
            method={method}
            tones={tones}
            company={claims.company}
            {...props}
          />
        ) : null;
      })}
    </>
  );
}
