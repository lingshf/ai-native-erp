import type { FieldName } from "./use-schedule-form.ts";

// FG32-A §11: the new schedule form's inputs; a field's refusal sits right below it.

const inputTypes: Partial<Record<FieldName, string>> = { startDate: "date", endDate: "date" };

/** One fieldset of radios with nothing preselected (OQ-08). */
export function Radios<Value extends string>({
  name,
  legend,
  values,
  checked,
  label,
  refusal,
  onChange,
}: {
  name: string;
  legend: string;
  values: readonly Value[];
  checked: Value | null;
  label: (value: Value) => string;
  refusal?: string | undefined;
  onChange: (value: Value) => void;
}) {
  const errorId = `${name}-error`;
  return (
    <fieldset className="ui-field" aria-describedby={refusal ? errorId : undefined}>
      <legend>{legend}</legend>
      {values.map((value) => (
        <label key={value}>
          <input
            type="radio"
            name={name}
            value={value}
            checked={checked === value}
            onChange={() => onChange(value)}
          />{" "}
          {label(value)}
        </label>
      ))}
      {refusal && (
        <p id={errorId} className="ui-error-text">
          {refusal}
        </p>
      )}
    </fieldset>
  );
}

/** A labelled text input; the amount asks for a decimal keyboard. */
export function TextField({
  field,
  label,
  value,
  refusal,
  onChange,
}: {
  field: FieldName;
  label: string;
  value: string;
  refusal?: string | undefined;
  onChange: (value: string) => void;
}) {
  const id = `deferral-${field}`;
  const errorId = `${id}-error`;
  return (
    <div className="ui-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={inputTypes[field] ?? "text"}
        inputMode={field === "amount" ? "decimal" : undefined}
        value={value}
        aria-invalid={refusal ? true : undefined}
        aria-describedby={refusal ? errorId : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {refusal && (
        <p id={errorId} className="ui-error-text">
          {refusal}
        </p>
      )}
    </div>
  );
}
