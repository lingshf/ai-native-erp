import type { SupportAllocationFigures } from "@erp/core/contracts/support-allocation";
import type { Language } from "../ui/labels.ts";
import { decimalText } from "./page-text.ts";
import { departmentLabel } from "./support-allocation-field.tsx";
import type { SupportText } from "./support-allocation-labels.ts";

export type StepsProps = {
  result: SupportAllocationFigures;
  serviceNames: readonly string[];
  language: Language;
  t: SupportText;
};

/** Basis points as a two-decimal percent, e.g. 1000 → "10.00". */
const percent = (bp: number) => `${Math.trunc(bp / 100)}.${`${bp % 100}`.padStart(2, "0")}`;

/** Each step's pool and the shares the step leaves out because their department is done. */
function StepDown({ result, serviceNames, language, t }: StepsProps) {
  const names = serviceNames.map((name, i) => departmentLabel(`S${i + 1}`, name));
  const amount = (value: string) => decimalText(value, language);
  return (
    <li>
      <h4>{t("support.stepDown.title")}</h4>
      <p>{t("support.stepDown", { order: names.join(" → ") })}</p>
      <ul className="support-figures">
        {result.stepDown.pools.map((pool, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a department is its position in the inputs.
          <li key={`S${i + 1}`}>
            {t("support.stepDown.pool", { code: names[i] ?? "", pool: amount(pool) })}
          </li>
        ))}
      </ul>
      {result.stepDown.ignoredBp.map((bp, i) =>
        bp > 0 ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: a department is its position in the inputs.
          <p key={`S${i + 1}`}>
            {t("support.stepDown.ignored", {
              code: names[i] ?? "",
              share: decimalText(percent(bp), language),
            })}
          </p>
        ) : null,
      )}
    </li>
  );
}

/** Each support department's total cost after mutual services; never added up. */
function Reciprocal({ result, serviceNames, language, t }: StepsProps) {
  return (
    <li>
      <h4>{t("support.reciprocal.title")}</h4>
      <p>{t("support.reciprocal")}</p>
      <ul className="support-figures">
        {result.reciprocal.totalCosts.map((cost, i) => {
          const code = departmentLabel(`S${i + 1}`, serviceNames[i] ?? "");
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: a department is its position in the inputs.
            <li key={`S${i + 1}`}>
              {t("support.reciprocal.totalCost", { code, amount: decimalText(cost, language) })}
            </li>
          );
        })}
      </ul>
      <p className="support-note">{t("support.reciprocal.note")}</p>
    </li>
  );
}

/** FAMA-42 (D1120): how each of the three methods arrives at its column, with its figures. */
export function SupportAllocationSteps(props: StepsProps) {
  const { t } = props;
  return (
    <ol className="support-steps">
      <li>
        <h4>{t("support.direct.title")}</h4>
        <p>{t("support.direct")}</p>
      </li>
      <StepDown {...props} />
      <Reciprocal {...props} />
      <li>
        <p className="support-note">{t("support.rounding")}</p>
      </li>
    </ol>
  );
}
