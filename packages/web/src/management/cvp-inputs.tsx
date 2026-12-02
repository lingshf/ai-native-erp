import { type FormEvent, useState } from "react";
import type { CvpInputsDto } from "@erp/core/contracts/management-accounting";
import { FastTab } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Language } from "../ui/labels.ts";
import { type CvpText, cvpNumber } from "./cvp-labels.ts";
import { type CvpOptions, useCvpActuals } from "./use-cvp.ts";

export const inputKeys = [
  "price",
  "unitVariableCost",
  "fixedCost",
  "targetProfit",
  "actualVolume",
] as const satisfies readonly (keyof CvpInputsDto)[];

/** Teaching sample MA-1 (FAMA-03), the same numbers as `@erp/core/textbook` `ma1Cvp.inputs`. */
export const ma1Inputs: CvpInputsDto = {
  price: "60",
  unitVariableCost: "36",
  fixedCost: "12000",
  targetProfit: "6000",
  actualVolume: "800",
};

/** The five inputs, the MA-1 sample button and Calculate. */
export function CvpInputsCard({
  inputs,
  setInputs,
  calculate,
  pending,
  t,
}: {
  inputs: CvpInputsDto;
  setInputs: (inputs: CvpInputsDto) => void;
  calculate: (inputs: CvpInputsDto) => void;
  pending: boolean;
  t: CvpText;
}) {
  function submit(event: FormEvent) {
    event.preventDefault();
    calculate(inputs);
  }
  return (
    <form className="card cvp-inputs" aria-labelledby="cvp-inputs-title" onSubmit={submit}>
      <h3 id="cvp-inputs-title">{t("cvp.inputs")}</h3>
      <fieldset className="ui-form-grid" disabled={pending}>
        {inputKeys.map((key) => (
          <div className="ui-field" key={key}>
            <label htmlFor={`cvp-${key}`}>{t(`cvp.${key}`)}</label>
            <input
              id={`cvp-${key}`}
              inputMode="decimal"
              required
              pattern="(0|[1-9]\d{0,11})(\.\d{1,6})?"
              title={t("cvp.invalidInput")}
              value={inputs[key]}
              onChange={(event) => setInputs({ ...inputs, [key]: event.target.value.trim() })}
            />
          </div>
        ))}
      </fieldset>
      <div className="ui-form-actions">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? t("cvp.calculating") : t("cvp.calculate")}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={pending}
          onClick={() => {
            setInputs(ma1Inputs);
            calculate(ma1Inputs);
          }}
        >
          {t("cvp.sample")}
        </button>
      </div>
    </form>
  );
}

type ActualsProps = {
  company: string;
  options: CvpOptions;
  month: string;
  setMonth: (month: string) => void;
  fill: (actuals: Omit<CvpInputsDto, "targetProfit">) => void;
  language: Language;
  t: CvpText;
};

/** "Take this month's actuals": month, product and fixed-cost accounts, then fill the inputs. */
export function CvpActualsTab(props: ActualsProps) {
  const { company, options, month, setMonth, fill, language, t } = props;
  const actuals = useCvpActuals();
  const [product, setProduct] = useState("");
  const [accounts, setAccounts] = useState<readonly string[]>([]);
  const chosenProduct = product || options.products[0]?.code || "";
  const toggle = (code: string) =>
    setAccounts(accounts.includes(code) ? accounts.filter((a) => a !== code) : [...accounts, code]);
  function submit(event: FormEvent) {
    event.preventDefault();
    const request = { company, month, product: chosenProduct, expenseAccounts: [...accounts] };
    actuals.mutate(request, {
      onSuccess: (result) => {
        if (result.status !== "result") return;
        const { price, unitVariableCost, fixedCost, volume } = result;
        fill({ price, unitVariableCost, fixedCost, actualVolume: volume });
      },
    });
  }
  const data = actuals.data;
  return (
    <FastTab id="cvp-actuals" title={t("cvp.actuals")}>
      <form onSubmit={submit}>
        <p className="ui-hint">{t("cvp.actualsHint")}</p>
        <fieldset className="ui-form-grid" disabled={actuals.isPending}>
          <div className="ui-field">
            <label htmlFor="cvp-month">{t("cvp.month")}</label>
            <select id="cvp-month" value={month} onChange={(e) => setMonth(e.target.value)}>
              {options.months.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </div>
          <div className="ui-field">
            <label htmlFor="cvp-product">{t("cvp.product")}</label>
            <select
              id="cvp-product"
              value={chosenProduct}
              onChange={(e) => setProduct(e.target.value)}
            >
              {options.products.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.code} · {item.data.name}
                </option>
              ))}
            </select>
          </div>
          <fieldset className="ui-field ui-span-2 cvp-accounts">
            <legend>{t("cvp.expenseAccounts")}</legend>
            {options.accounts.map((account) => (
              <label key={account.code}>
                <input
                  type="checkbox"
                  checked={accounts.includes(account.code)}
                  onChange={() => toggle(account.code)}
                />{" "}
                {account.code} · {account.name}
              </label>
            ))}
          </fieldset>
        </fieldset>
        <div className="ui-form-actions">
          <button
            type="submit"
            className="btn btn-secondary"
            disabled={actuals.isPending || !month || !chosenProduct}
          >
            {actuals.isPending ? t("cvp.fetching") : t("cvp.fetch")}
          </button>
        </div>
        {data?.status === "result" && (
          <MessageBar tone="success" role="status">
            {t("cvp.filled", {
              product: chosenProduct,
              month,
              volume: cvpNumber(data.volume, language),
              revenue: cvpNumber(data.revenue, language),
              cost: cvpNumber(data.cost, language),
              currency: data.currency,
            })}
          </MessageBar>
        )}
        {data?.status === "invalid" && (
          <MessageBar tone="danger" role="alert">
            {data.issues.map((issue) => issueText(issue, t, accounts)).join(" ")}
          </MessageBar>
        )}
        {actuals.isError && (
          <MessageBar tone="danger" role="alert">
            {t("master.error")}
          </MessageBar>
        )}
      </form>
    </FastTab>
  );
}

type Issue = { path: readonly (string | number)[]; code: string };
const issueCodes = [
  "contribution_not_positive",
  "invalid_decimal",
  "not_expense_account",
  "no_sales",
  "foreign_currency_sales",
] as const;

/** An issue in words; a field is named by its label, an account by its code. */
export function issueText(issue: Issue, t: CvpText, accounts: readonly string[] = []): string {
  const code = issueCodes.find((known) => known === issue.code);
  if (!code) return t("master.error");
  const [head, index] = issue.path;
  const input = inputKeys.find((key) => key === head);
  const field =
    typeof index === "number" ? (accounts[index] ?? "") : input ? t(`cvp.${input}`) : "";
  return t(`cvp.issue.${code}`, { field });
}
