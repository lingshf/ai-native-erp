import type {
  ProcessCostingMethod,
  ProcessPostingFigures,
} from "@erp/core/contracts/costing-posting";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { CostingText } from "./costing-labels.ts";

const rows = ["totalCost", "openingWip", "completed", "endingWip", "roundingAdjustment"] as const;

/**
 * GL-COST-02 §1, §2: the process costing summary for the chosen method. While teaching, a rounding
 * other than 0 is explained under its own row, never under a journal line: the work in process line
 * may not exist (case 8).
 */
export function ProcessSummary({
  method,
  figures,
  teaching,
  language,
  t,
}: {
  method: ProcessCostingMethod;
  figures: ProcessPostingFigures;
  teaching: boolean;
  language: Language;
  t: CostingText;
}) {
  const amount = (value: string) => decimalText(value, language);
  const rounded = figures.roundingAdjustment !== "0.00";
  return (
    <div className="grid-wrap">
      <table className="grid costing-summary">
        <caption>{t("costing.summary", { method: t(`costing.method.${method}`) })}</caption>
        <tbody>
          {rows.map((row) => (
            <tr key={row}>
              <th scope="row">{t(`costing.summary.${row}`)}</th>
              <td className="num">{amount(figures[row])}</td>
            </tr>
          ))}
          {teaching && rounded && (
            <tr>
              <td colSpan={2}>
                <small className="costing-rounding">
                  {t("costing.rounding", {
                    posted: amount(figures.postedEndingWip),
                    shown: amount(figures.endingWip),
                    amount: amount(figures.roundingAdjustment),
                  })}
                </small>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
