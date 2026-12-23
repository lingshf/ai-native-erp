import { type FormEvent, useEffect, useRef, useState } from "react";
import type { FxRateDto } from "@erp/core/contracts/fx";
import { MessageBar } from "../ui/components/index.tsx";
import type { FxText } from "../ui/fx-labels.ts";
import { localToday } from "../ui/this-month.ts";
import { postRate } from "./fx-api.ts";
import type { RateType } from "./fx-address.ts";
import { Failure, Field, fieldError, useProblem, useWrite } from "./fx-parts.tsx";

/** The page only hints at empty or non-decimal text; range and places are the server's (FX-01). */
const decimalText = /^\d*\.?\d*$/u;

type EntryProps = {
  t: FxText;
  company: string;
  type: RateType;
  currency: string;
  onSaved: (row: FxRateDto) => void;
  onAddCurrency: () => void;
};

/** Records a rate as typed; a second save on the same day becomes the next version (§4.4). */
export function RateEntry({ t, company, type, currency, onSaved, onAddCurrency }: EntryProps) {
  const [validFrom, setValidFrom] = useState(() => localToday());
  const [rate, setRate] = useState("");
  const [factor, setFactor] = useState("1");
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);
  const [saved, setSaved] = useState(false);
  const saveButton = useRef<HTMLButtonElement>(null);
  const save = useWrite(
    () => postRate(company, { type, currency, validFrom, rate, factor: Number(factor), note }),
    (row) => {
      setRate("");
      setNote("");
      setTried(false);
      setSaved(true);
      onSaved(row);
    },
  );
  // The pending save disables [Save] and drops its focus; a success hands it back (AC 8a).
  useEffect(() => {
    if (!saved || save.pending) return;
    setSaved(false);
    saveButton.current?.focus();
  }, [saved, save.pending]);
  const problem = useProblem(save.error);
  const hint = (tried && rate === "") || !decimalText.test(rate) ? t("fx.rateHint") : null;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (rate !== "" && !hint) save.run();
    else document.getElementById("fx-rate")?.focus();
  };
  const text = (value: string, set: (next: string) => void) => ({
    value,
    onChange: (event: { target: { value: string } }) => set(event.target.value),
  });
  return (
    <form className="ui-form-grid" aria-label={t("fx.rates")} onSubmit={submit}>
      <Field
        id="fx-validFrom"
        label={t("fx.validFrom")}
        error={fieldError(t, problem, "validFrom")}
      >
        {(aria) => <input {...aria} type="date" {...text(validFrom, setValidFrom)} />}
      </Field>
      <Field id="fx-rate" label={t("fx.rate")} error={hint ?? fieldError(t, problem, "rate")}>
        {(aria) => <input {...aria} inputMode="decimal" {...text(rate, setRate)} />}
      </Field>
      <Field id="fx-factor" label={t("fx.factor")} error={fieldError(t, problem, "factor")}>
        {(aria) => <input {...aria} inputMode="numeric" {...text(factor, setFactor)} />}
      </Field>
      <Field id="fx-note" label={t("fx.note")} error={fieldError(t, problem, "note")}>
        {(aria) => <input {...aria} maxLength={200} {...text(note, setNote)} />}
      </Field>
      <div className="ui-form-actions">
        <button ref={saveButton} type="submit" className="btn btn-primary" disabled={save.pending}>
          {t("fx.save")}
        </button>
      </div>
      {problem?.kind === "currencyUnknown" && (
        <MessageBar tone="danger" role="alert">
          <p>{t("fx.error.currencyUnknown")}</p>
          <button type="button" className="btn btn-secondary" onClick={onAddCurrency}>
            {t("fx.addCurrency")}
          </button>
        </MessageBar>
      )}
      {problem?.kind === "failed" && <Failure t={t} onRetry={save.run} />}
    </form>
  );
}
