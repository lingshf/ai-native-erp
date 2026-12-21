import {
  type ProductPricingFigures,
  type ProductPricingInput,
  productPricingClaimFigures,
  productPricingClaimText,
  productPricingFieldText,
  productPricingTeaching,
} from "@erp/core/contracts/product-pricing";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { ProductPricingKey, ProductPricingText } from "./product-pricing-labels.ts";

type Shown = { result: ProductPricingFigures; language: Language; t: ProductPricingText };
type Row = Exclude<keyof ProductPricingFigures, "status" | "claims"> | "targetPrice";
type Amounts = Record<Row, string>;

/** The cost-plus table's five rows, VMC … P2. */
const costPlusRows = [
  "unitVariableCost",
  "unitFixedOverhead",
  "unitManufacturingCost",
  "fullCostPlusPrice",
  "variableCostPlusPrice",
] as const satisfies readonly Row[];
/** The target-costing table's four rows; TP is the input. Each shows even when zero. */
const targetRows = [
  "targetPrice",
  "unitTargetProfit",
  "targetCost",
  "costGap",
] as const satisfies readonly Row[];

/** A negative amount is emphasised and also carries its minus sign, not only the colour. */
const amountClass = (amount: string) => (amount.startsWith("-") ? "num pp-emphasis" : "num");

type TableProps = Omit<Shown, "result"> & {
  title: ProductPricingKey;
  rows: readonly Row[];
  amounts: Amounts;
  signNote?: boolean;
};

/** One two-column table (item, amount); every amount stays on one line (rule 28). */
function PricingTable({ title, rows, amounts, signNote, language, t }: TableProps) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid pp-table" aria-label={t(title)}>
        <thead>
          <tr>
            <th scope="col">{t("pp.item")}</th>
            <th scope="col" className="num">
              {t("pp.amount")}
            </th>
          </tr>
          {signNote && (
            <tr>
              <th scope="colgroup" colSpan={2} className="pp-sign-note">
                {t("pp.signNote")}
              </th>
            </tr>
          )}
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row}>
              <th scope="row">{t(`pp.row.${row}`)}</th>
              <td className={amountClass(amounts[row])}>{decimalText(amounts[row], language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * FAMA-76 (D1310): the cost-plus and target-costing tables, the claim sentences — the cost gap,
 * then the full-cost-plus price, then the detail sentence — then the fixed teaching paragraph and
 * the selling-and-administrative-costs note. The sentences are the shared wording chosen only by
 * `result.claims` (S63 rules 23, 27, 31).
 */
export function ProductPricingResult({ input, ...shown }: Shown & { input: ProductPricingInput }) {
  const { result, language, t } = shown;
  const format = (value: string) => decimalText(value, language);
  const targetPrice = productPricingFieldText("targetPrice", input.targetPrice);
  const sentences = productPricingClaimText(
    language,
    result.claims,
    productPricingClaimFigures(result, targetPrice, format),
  );
  const amounts: Amounts = { ...result, targetPrice };
  const table = { amounts, language, t };
  return (
    <div className="pp-results-body">
      <h4>{t("pp.costPlus")}</h4>
      <PricingTable title="pp.costPlus" rows={costPlusRows} {...table} />
      <h4>{t("pp.targetCosting")}</h4>
      <PricingTable title="pp.targetCosting" rows={targetRows} signNote {...table} />
      {sentences.map((sentence) => (
        <p key={sentence} className="pp-claim">
          {sentence}
        </p>
      ))}
      <p className="pp-note">
        {productPricingTeaching(language).join(language === "zh" ? "" : " ")}
      </p>
      <p className="pp-note pp-simplified">{t("pp.simplified")}</p>
    </div>
  );
}
