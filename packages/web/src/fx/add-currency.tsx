import { type FormEvent, useState } from "react";
import type { FxCurrencyDto } from "@erp/core/contracts/fx";
import { MessageBar } from "../ui/components/index.tsx";
import type { FxText } from "../ui/fx-labels.ts";
import { postCurrency } from "./fx-api.ts";
import { Failure, Field, fieldError, useProblem, useWrite } from "./fx-parts.tsx";

const scales = ["0", "1", "2", "3", "4"];

/** [Add currency]: code and decimals; the decimals are fixed once registered (§11). */
export function AddCurrency({
  t,
  company,
  onAdded,
}: {
  t: FxText;
  company: string;
  onAdded: (row: FxCurrencyDto) => void;
}) {
  const [code, setCode] = useState("");
  const [scale, setScale] = useState("2");
  const add = useWrite(
    () => postCurrency(company, { code, scale: Number(scale) }),
    (row) => {
      setCode("");
      onAdded(row);
    },
  );
  const problem = useProblem(add.error);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    add.run();
  };
  return (
    <form className="ui-form-grid" aria-label={t("fx.addCurrency")} onSubmit={submit}>
      <Field id="fx-code" label={t("fx.code")} error={fieldError(t, problem, "code")}>
        {(aria) => (
          <input
            {...aria}
            value={code}
            maxLength={3}
            autoComplete="off"
            onChange={(event) => setCode(event.target.value.toUpperCase())}
          />
        )}
      </Field>
      <Field id="fx-scale" label={t("fx.scale")} error={fieldError(t, problem, "scale")}>
        {(aria) => (
          <select {...aria} value={scale} onChange={(event) => setScale(event.target.value)}>
            {scales.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        )}
      </Field>
      <div className="ui-form-actions">
        <button type="submit" className="btn btn-primary" disabled={add.pending}>
          {t("fx.addCurrency")}
        </button>
      </div>
      {problem?.kind === "conflict" && (
        <MessageBar tone="danger" role="alert">
          <p>{t("fx.error.duplicate")}</p>
        </MessageBar>
      )}
      {problem?.kind === "failed" && <Failure t={t} onRetry={() => add.run()} />}
    </form>
  );
}
