import type { JointProductsFigures } from "@erp/core/contracts/joint-products";
import type { Language } from "../ui/labels.ts";
import { productLabel } from "./joint-products-field.tsx";
import type { JointText } from "./joint-products-labels.ts";
import { decimalText } from "./page-text.ts";

type Shown = {
  result: JointProductsFigures;
  names: readonly string[];
  language: Language;
  t: JointText;
};

const methods = ["physical", "salesValue", "netRealisable"] as const;

/** The method columns' header row, after a first column named by `first`. */
function MethodHead({ first, t }: { first: string; t: JointText }) {
  return (
    <thead>
      <tr>
        <th scope="col">{first}</th>
        {methods.map((method) => (
          <th key={method} scope="col" className="num">
            {t(`joint.column.${method}`)}
          </th>
        ))}
      </tr>
    </thead>
  );
}

type RowsProps = Omit<Shown, "result" | "t"> & {
  values: Record<(typeof methods)[number], readonly string[]>;
  heading?: string;
};

/** One row per product, a column per method; `values[method][k]` is product k's figure. */
function ProductRows({ values, names, language, heading }: RowsProps) {
  return (
    <tbody>
      {heading && (
        <tr className="joint-group">
          <th scope="colgroup" colSpan={methods.length + 1}>
            {heading}
          </th>
        </tr>
      )}
      {names.map((name, k) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a product is its position in the inputs.
        <tr key={`J${k + 1}`}>
          <th scope="row">{productLabel(k, name)}</th>
          {methods.map((method) => (
            <td key={method} className="num">
              {decimalText(values[method][k] ?? "0.00", language)}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  );
}

/** Each method's amounts and their totals with the identity, then each method's cost per unit. */
function ComparisonTable({ result, names, language, t }: Shown) {
  const total = decimalText(result.jointCost, language);
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid joint-table" aria-labelledby="joint-results">
        <MethodHead first={t("joint.column.product")} t={t} />
        <ProductRows values={result} names={names} language={language} />
        <tbody>
          <tr className="joint-total">
            <th scope="row">{t("joint.total")}</th>
            {methods.map((method) => (
              <td key={method} className="num">
                {total}
              </td>
            ))}
          </tr>
        </tbody>
        <ProductRows
          values={result.unitCosts}
          names={names}
          language={language}
          heading={t("joint.unitCosts")}
        />
      </table>
      <p className="joint-note joint-table-note">{t("joint.identity", { total })}</p>
      <p className="joint-note joint-table-note">{t("joint.unitNote")}</p>
    </div>
  );
}

/** A positive increment shows its plus sign; zero and negative ones show as written. */
const increment = (value: string, language: Language) =>
  `${!value.startsWith("-") && /[1-9]/u.test(value) ? "+" : ""}${decimalText(value, language)}`;

/** Each product with processing data: its net realisable value, split-off value and increment. */
function DecisionTable({ result, names, language, t }: Shown) {
  const amount = (value: string) => decimalText(value, language);
  if (result.decisions.length === 0) return <p className="joint-note">{t("joint.noDecision")}</p>;
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid joint-table" aria-labelledby="joint-decisions">
        <thead>
          <tr>
            <th scope="col">{t("joint.column.product")}</th>
            <th scope="col" className="num">
              {t("joint.column.nrv")}
            </th>
            <th scope="col" className="num">
              {t("joint.column.splitValue")}
            </th>
            <th scope="col" className="num">
              {t("joint.column.increment")}
            </th>
            <th scope="col">{t("joint.column.choice")}</th>
          </tr>
        </thead>
        <tbody>
          {result.decisions.map(({ seq, increment: delta, choice }) => {
            const product = result.products[seq - 1];
            return (
              <tr key={seq}>
                <th scope="row">{productLabel(seq - 1, names[seq - 1] ?? "")}</th>
                <td className="num">{amount(product?.nrv ?? "0.00")}</td>
                <td className="num">{amount(product?.salesValue ?? "0.00")}</td>
                <td className="num">{increment(delta, language)}</td>
                <td>{t(`joint.choice.${choice}`)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="joint-note joint-table-note">{t("joint.irrelevant")}</p>
    </div>
  );
}

/** How each method weighs the products, and how the cents are split. */
function MethodNotes({ t }: { t: JointText }) {
  return (
    <section className="joint-methods" aria-labelledby="joint-methods">
      <h4 id="joint-methods">{t("joint.methods")}</h4>
      <ul className="joint-figures">
        {methods.map((method) => (
          <li key={method}>{t(`joint.method.${method}`)}</li>
        ))}
        <li>{t("joint.rounding")}</li>
      </ul>
    </section>
  );
}

/** FAMA-44 (D1130): the three methods side by side, then the sell-or-process decisions. */
export function JointProductsResult(props: Shown) {
  return (
    <div className="joint-results-body">
      <ComparisonTable {...props} />
      <h4 id="joint-decisions">{props.t("joint.decisions")}</h4>
      <DecisionTable {...props} />
      <MethodNotes t={props.t} />
    </div>
  );
}
