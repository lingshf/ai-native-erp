import { type FormEvent, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import type { VarianceInputsDto } from "@erp/core/contracts/variance";
import type { VarianceText } from "./variance-labels.ts";

/** Teaching sample MA-2 (FAMA-07), the same numbers as `@erp/core/textbook` `ma2StandardCost.inputs`. */
export const ma2Inputs: VarianceInputsDto = {
  units: "1000",
  standardQuantity: "2",
  standardPrice: "15",
  actualQuantity: "2100",
  actualPrice: "14.5",
  standardHours: "0.5",
  standardRate: "40",
  actualHours: "520",
  actualRate: "41",
};

type InputKey = keyof VarianceInputsDto;
const cards = [
  ["variance.card", ["standardQuantity", "standardPrice", "standardHours", "standardRate"]],
  ["variance.actuals", ["units", "actualQuantity", "actualPrice", "actualHours", "actualRate"]],
] as const satisfies readonly (readonly [string, readonly InputKey[]])[];

/** The standard cost card, the actuals and the entry date, the MA-2 button and Calculate. */
export function VarianceInputsCard({
  inputs,
  setInputs,
  date,
  setDate,
  calculate,
  pending,
  t,
}: {
  inputs: VarianceInputsDto;
  setInputs: (inputs: VarianceInputsDto) => void;
  date: string;
  setDate: (date: string) => void;
  calculate: (inputs: VarianceInputsDto) => void;
  pending: boolean;
  t: VarianceText;
}) {
  function submit(event: FormEvent) {
    event.preventDefault();
    calculate(inputs);
  }
  function loadSample() {
    setInputs(ma2Inputs);
    calculate(ma2Inputs);
  }
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880): the deep link `?sample=MA-2` loads the sample once and leaves the address, so a
  // refresh does not. Kept in this chunk: a shared hook costs a chunk on both pages (bundle budget).
  useEffect(() => {
    if (params.get("sample") !== "MA-2") return;
    params.delete("sample");
    setParams(params, { replace: true });
    loadSample();
  });
  return (
    <form className="variance-inputs" aria-label={t("variance.title")} onSubmit={submit}>
      <div className="variance-cards">
        {cards.map(([title, keys]) => (
          <fieldset className="card ui-form-grid" disabled={pending} key={title}>
            <legend>{t(title)}</legend>
            {keys.map((key) => (
              <div className="ui-field" key={key}>
                <label htmlFor={`variance-${key}`}>{t(`variance.${key}`)}</label>
                <input
                  id={`variance-${key}`}
                  inputMode={key === "units" ? "numeric" : "decimal"}
                  required
                  pattern={key === "units" ? "[1-9]\\d{0,6}" : "(0|[1-9]\\d{0,9})(\\.\\d{1,4})?"}
                  title={t("variance.invalidInput")}
                  value={inputs[key]}
                  onChange={(event) => setInputs({ ...inputs, [key]: event.target.value.trim() })}
                />
              </div>
            ))}
          </fieldset>
        ))}
      </div>
      <div className="ui-form-actions">
        <div className="ui-field">
          <label htmlFor="variance-date">{t("variance.date")}</label>
          <input
            id="variance-date"
            type="date"
            required
            value={date}
            disabled={pending}
            onChange={(event) => setDate(event.target.value)}
          />
        </div>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? t("variance.calculating") : t("variance.calculate")}
        </button>
        <button type="button" className="btn btn-secondary" disabled={pending} onClick={loadSample}>
          {t("variance.sample")}
        </button>
      </div>
    </form>
  );
}
