import type { SupportAllocationFigures } from "@erp/core/contracts/support-allocation";
import type { Language } from "../ui/labels.ts";
import { decimalText } from "./page-text.ts";
import { departmentLabel } from "./support-allocation-field.tsx";
import type { SupportText } from "./support-allocation-labels.ts";
import { SupportAllocationSteps } from "./support-allocation-steps.tsx";

type Shown = {
  result: SupportAllocationFigures;
  serviceNames: readonly string[];
  productionNames: readonly string[];
  language: Language;
  t: SupportText;
};

const methods = ["direct", "stepDown", "reciprocal"] as const;

/** Each method's amounts for the production departments, in their order. */
const columnsOf = (result: SupportAllocationFigures) => ({
  direct: result.direct,
  stepDown: result.stepDown.totals,
  reciprocal: result.reciprocal.totals,
});

/** One row per production department, a column per method, and the totals with the identity. */
function ComparisonTable({ result, productionNames, language, t }: Omit<Shown, "serviceNames">) {
  const amount = (value: string) => decimalText(value, language);
  const columns = columnsOf(result);
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid support-table" aria-labelledby="support-results">
        <thead>
          <tr>
            <th scope="col">{t("support.column.department")}</th>
            {methods.map((method) => (
              <th key={method} scope="col" className="num">
                {t(`support.column.${method}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {productionNames.map((name, k) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a department is its position in the inputs.
            <tr key={`P${k + 1}`}>
              <th scope="row">{departmentLabel(`P${k + 1}`, name)}</th>
              {methods.map((method) => (
                <td key={method} className="num">
                  {amount(columns[method][k] ?? "0.00")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="support-total">
            <th scope="row">{t("support.total")}</th>
            {methods.map((method) => (
              <td key={method} className="num">
                {amount(result.costTotal)}
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
      <p className="support-note support-table-note">
        {t("support.identity", { total: amount(result.costTotal) })}
      </p>
    </div>
  );
}

/** FAMA-42 (D1120): the three methods side by side, then how each one gets its column. */
export function SupportAllocationResult(props: Shown) {
  const { productionNames, serviceNames, ...rest } = props;
  return (
    <div className="support-results-body">
      <ComparisonTable {...rest} productionNames={productionNames} />
      <SupportAllocationSteps {...rest} serviceNames={serviceNames} />
    </div>
  );
}
