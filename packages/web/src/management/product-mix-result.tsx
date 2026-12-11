import {
  type ProductMixFigures,
  type ProductMixProductShown,
  productMixClaims,
} from "@erp/core/contracts/product-mix";
import type { Language } from "../ui/labels.ts";
import type { ProductMixKey, ProductMixText } from "./product-mix-labels.ts";
import { decimalText } from "./page-text.ts";

type Shown = { result: ProductMixFigures; language: Language; t: ProductMixText };

/** The products in ranked order; those with no positive contribution go last, in input order. */
const ranked = (products: readonly ProductMixProductShown[]) =>
  [...products].sort(
    (a, b) => (a.rank ?? Number.MAX_SAFE_INTEGER) - (b.rank ?? Number.MAX_SAFE_INTEGER),
  );

/** Never colour alone (D993 AC3): each state has its own word and its own sign. */
function demandState(product: ProductMixProductShown): [string, ProductMixKey] {
  if (product.negativeMargin) return ["✖", "productMix.notProduced"];
  return product.demandMet ? ["✔", "productMix.demandMet"] : ["◐", "productMix.demandUnmet"];
}

const signed = (value: string, language: Language) =>
  `${/^[1-9]|^0\.(?!00$)/u.test(value) ? "+" : ""}${decimalText(value, language)}`;

/** A captioned table of the products whose first column stays in view on narrow screens. */
function ProductTable({
  frame,
  caption,
  columns,
  rows,
  t,
}: {
  frame: "ranking" | "plan";
  caption: ProductMixKey;
  columns: readonly ProductMixKey[];
  rows: readonly (readonly [label: string, cells: readonly string[]])[];
  t: ProductMixText;
}) {
  return (
    <div className={`card grid-wrap scroll-hint product-mix-${frame}`}>
      <table className="grid product-mix-table">
        <caption>{t(caption)}</caption>
        <thead>
          <tr>
            <th scope="col">{t("productMix.label")}</th>
            {columns.map((column) => (
              <th key={column} scope="col" className="num">
                {t(column)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, cells], index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: two products may share a name.
            <tr key={index}>
              <th scope="row">{label}</th>
              {cells.map((cell, at) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: the cells follow the columns.
                <td key={at} className="num">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Block 1: each product's unit contribution, its contribution per hour and its rank. */
function Ranking({ result, language, t }: Shown) {
  const rows = ranked(result.products).map(
    (product) =>
      [
        product.label,
        [
          decimalText(product.unitContribution, language),
          decimalText(product.contributionPerHour, language),
          product.rank === null ? t("productMix.notRanked") : String(product.rank),
        ],
      ] as const,
  );
  const columns = [
    "productMix.unitContribution",
    "productMix.contributionPerHour",
    "productMix.rank",
  ] as const;
  return (
    <ProductTable
      frame="ranking"
      caption="productMix.rankingTable"
      columns={columns}
      rows={rows}
      t={t}
    />
  );
}

/** Block 2: the units, hours and contribution of each, and whether its demand is met. */
function Plan({ result, language, t }: Shown) {
  const rows = ranked(result.products).map((product) => {
    const [icon, state] = demandState(product);
    return [
      product.label,
      [
        decimalText(String(product.quantity), language),
        decimalText(product.hoursUsed, language),
        decimalText(product.contribution, language),
        `${icon} ${t(state)}`,
      ],
    ] as const;
  });
  const columns = [
    "productMix.quantity",
    "productMix.hoursUsed",
    "productMix.contribution",
    "productMix.demand",
  ] as const;
  return (
    <ProductTable frame="plan" caption="productMix.planTable" columns={columns} rows={rows} t={t} />
  );
}

/** The hints under the profit: why one more hour adds nothing, and who is not produced (D992). */
function hourHints({ result }: Shown): ProductMixKey[] {
  const { nextContributionPerHour, extraHourContribution } = result.totals;
  if (nextContributionPerHour !== null)
    return extraHourContribution === "0.00" ? ["productMix.extraHourZero"] : [];
  if (result.products.every((product) => product.rank === null)) return ["productMix.noneRanked"];
  const notPositive = result.products.some((product) => product.negativeMargin);
  return notPositive ? ["productMix.allMet", "productMix.notPositive"] : ["productMix.allMet"];
}

/** Block 3: total contribution down to profit, the idle hours and what one more hour is worth. */
function Profit(shown: Shown) {
  const { result, language, t } = shown;
  const { totals } = result;
  const lines = [
    ["productMix.totalContribution", totals.contribution],
    ["productMix.fixedCosts", totals.fixedCosts],
    ["productMix.profit", totals.profit],
    ["productMix.idleHours", totals.idleHours],
    ["productMix.nextPerHour", totals.nextContributionPerHour],
    ["productMix.extraHour", totals.extraHourContribution],
  ] as const;
  return (
    <section className="card product-mix-profit" aria-labelledby="product-mix-profit">
      <h4 id="product-mix-profit">{t("productMix.profit")}</h4>
      <dl className="product-mix-figures">
        {lines.map(([key, value]) => (
          <div key={key} className={key === "productMix.profit" ? "product-mix-total" : undefined}>
            <dt>{t(key)}</dt>
            <dd className="num">{value === null ? "—" : decimalText(value, language)}</dd>
          </div>
        ))}
      </dl>
      {hourHints(shown).map((key) => (
        <p key={key} className="product-mix-note">
          {t(key)}
        </p>
      ))}
    </section>
  );
}

/** Block 4: the same allocation ranked by unit contribution instead, and the signed difference. */
function Contrast({ result, language, t }: Shown) {
  const { byUnitContribution: contrast, totals, products } = result;
  const units = products
    .map((product, index) => `${product.label} ${contrast.quantities[index]}`)
    .join(language === "zh" ? "、" : ", ");
  return (
    <section className="card product-mix-contrast" aria-labelledby="product-mix-contrast">
      <h4 id="product-mix-contrast">{t("productMix.contrast")}</h4>
      <p>
        {t("productMix.contrastLine", {
          byUnit: decimalText(contrast.profit, language),
          byHour: decimalText(totals.profit, language),
        })}
      </p>
      <p className="product-mix-note">{t("productMix.contrastUnits", { units })}</p>
      <p>
        {t("productMix.difference")}{" "}
        <strong className="num">{signed(contrast.difference, language)}</strong>
      </p>
      {productMixClaims(result).rankingNotOptimal && (
        <p className="product-mix-warning" role="note">
          <span aria-hidden="true">⚠ </span>
          {t("productMix.notOptimal")}
        </p>
      )}
    </section>
  );
}

/**
 * FAMA-24 (D993): ranking, production plan, profit and contrast; teaching mode adds the principles
 * of the constrained resource, the fixed costs and the whole-unit approximation.
 */
export function ProductMixResult({ teaching, ...shown }: Shown & { teaching: boolean }) {
  const { t } = shown;
  return (
    <>
      <Ranking {...shown} />
      <Plan {...shown} />
      <Profit {...shown} />
      <Contrast {...shown} />
      {teaching && (
        <section className="card product-mix-principles" aria-labelledby="product-mix-principles">
          <h4 id="product-mix-principles">{t("productMix.principlesTitle")}</h4>
          <p>{t("productMix.principlesResource")}</p>
          <p>{t("productMix.principlesFixed")}</p>
          <p>{t("productMix.principlesWhole")}</p>
        </section>
      )}
    </>
  );
}
