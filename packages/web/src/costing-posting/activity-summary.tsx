import type { ActivityPostingFigures } from "@erp/core/contracts/costing-posting";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { CostingText } from "./costing-labels.ts";

/**
 * GL-COST-03 §1, §2: the activity costing summary — the total posted, each product's ABC overhead
 * as MA-7 shows it, their sum and the rounding between. While teaching, it says the ledger keeps
 * only the total and, when the rounding is not 0, where it comes from.
 */
export function ActivitySummary({
  figures,
  teaching,
  language,
  t,
}: {
  figures: ActivityPostingFigures;
  teaching: boolean;
  language: Language;
  t: CostingText;
}) {
  const amount = (value: string) => decimalText(value, language);
  const { totalCost, products, allocatedShown, roundingAdjustment } = figures;
  const rounded = !/^-?0\.00$/u.test(roundingAdjustment);
  return (
    <div className="grid-wrap">
      <table className="grid costing-summary">
        <caption>{t("costing.activitySummary")}</caption>
        <tbody>
          <tr>
            <th scope="row">{t("costing.activitySummary.totalCost")}</th>
            <td className="num">{amount(totalCost)}</td>
          </tr>
          {products.map(({ name, abcOverhead }, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a product is its row; names are unique.
            <tr key={index}>
              <th scope="row">{t("costing.activitySummary.product", { product: name })}</th>
              <td className="num">{amount(abcOverhead)}</td>
            </tr>
          ))}
          <tr>
            <th scope="row">{t("costing.activitySummary.allocatedShown")}</th>
            <td className="num">{amount(allocatedShown)}</td>
          </tr>
          <tr>
            <th scope="row">{t("costing.summary.roundingAdjustment")}</th>
            <td className="num">{amount(roundingAdjustment)}</td>
          </tr>
          {teaching && (
            <tr>
              <td colSpan={2}>
                <small className="costing-rounding">
                  {t("costing.activityLedger")}
                  {rounded && (
                    <>
                      <br />
                      {t("costing.activityRounding", {
                        shown: amount(allocatedShown),
                        posted: amount(totalCost),
                        amount: amount(roundingAdjustment),
                      })}
                    </>
                  )}
                </small>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
