import { type FormEvent, useState } from "react";
import type { CvpActualsRequestDto, CvpInputsDto } from "@erp/core/contracts/management-accounting";
import { FastTab } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Language } from "../ui/labels.ts";
import { issueText } from "./cvp-inputs.tsx";
import { type CvpText, cvpNumber } from "./cvp-labels.ts";
import { type CvpOptions, type ListMore as ListMoreState, useCvpActuals } from "./use-cvp.ts";

type ActualsProps = {
  company: string;
  options: CvpOptions;
  month: string;
  setMonth: (month: string) => void;
  fill: (actuals: Omit<CvpInputsDto, "targetProfit">) => void;
  language: Language;
  t: CvpText;
};

/**
 * "Take this month's actuals": month, product and fixed-cost accounts, then fill the inputs. A
 * change to any of the three clears the last answer, which is always labelled by the request it
 * answered, so one month's amounts never show under another month's name.
 */
export function CvpActualsTab(props: ActualsProps) {
  const { company, options, month, setMonth, fill, language, t } = props;
  const actuals = useCvpActuals();
  const [product, setProduct] = useState("");
  const [accounts, setAccounts] = useState<readonly string[]>([]);
  const chosenProduct = product || options.products[0]?.code || "";
  const changed =
    <V,>(set: (value: V) => void) =>
    (value: V) => {
      actuals.reset();
      set(value);
    };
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
  const ready = !options.monthsLoading && month && chosenProduct;
  return (
    <FastTab id="cvp-actuals" title={t("cvp.actuals")}>
      <form onSubmit={submit}>
        <p className="ui-hint">{t("cvp.actualsHint")}</p>
        <ActualsFields
          options={options}
          disabled={actuals.isPending}
          month={month}
          setMonth={changed(setMonth)}
          product={chosenProduct}
          setProduct={changed(setProduct)}
          accounts={accounts}
          setAccounts={changed(setAccounts)}
          t={t}
        />
        <div className="ui-form-actions">
          <button
            type="submit"
            className="btn btn-secondary"
            disabled={actuals.isPending || !ready}
          >
            {actuals.isPending ? t("cvp.fetching") : t("cvp.fetch")}
          </button>
        </div>
        <ActualsAnswer actuals={actuals} language={language} t={t} />
      </form>
    </FastTab>
  );
}

type FieldsProps = {
  options: CvpOptions;
  disabled: boolean;
  month: string;
  setMonth: (month: string) => void;
  product: string;
  setProduct: (product: string) => void;
  accounts: readonly string[];
  setAccounts: (accounts: readonly string[]) => void;
  t: CvpText;
};

function ActualsFields(props: FieldsProps) {
  const { options, disabled, month, setMonth, product, setProduct, accounts, setAccounts, t } =
    props;
  const toggle = (code: string) =>
    setAccounts(accounts.includes(code) ? accounts.filter((a) => a !== code) : [...accounts, code]);
  return (
    <fieldset className="ui-form-grid" disabled={disabled}>
      <div className="ui-field">
        <label htmlFor="cvp-month">{t("cvp.month")}</label>
        <select id="cvp-month" value={month} onChange={(e) => setMonth(e.target.value)}>
          {options.months.map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
        <ListMore list={{ failed: options.monthsFailed }} label="" t={t} />
      </div>
      <div className="ui-field">
        <label htmlFor="cvp-product">{t("cvp.product")}</label>
        <select id="cvp-product" value={product} onChange={(e) => setProduct(e.target.value)}>
          {options.products.map((item) => (
            <option key={item.code} value={item.code}>
              {item.code} · {item.data.name}
            </option>
          ))}
        </select>
        <ListMore list={options.moreProducts} label={t("cvp.moreProducts")} t={t} />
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
        <ListMore list={options.moreAccounts} label={t("cvp.moreAccounts")} t={t} />
      </fieldset>
    </fieldset>
  );
}

/** Load the list's next page, or say a page failed and retry exactly that page. */
function ListMore({ list, label, t }: { list: ListMoreState; label: string; t: CvpText }) {
  if (list.failed)
    return (
      <MessageBar tone="danger" role="alert">
        {t("cvp.listFailed")}{" "}
        <button type="button" className="btn btn-secondary btn-sm" onClick={list.failed}>
          {t("master.retry")}
        </button>
      </MessageBar>
    );
  if (!list.more) return null;
  return (
    <button type="button" className="btn btn-secondary cvp-more" onClick={list.more}>
      {label}
    </button>
  );
}

type Actuals = ReturnType<typeof useCvpActuals>;

/** The answer to the request it was sent with, not to whatever the selectors show now. */
function ActualsAnswer({
  actuals,
  language,
  t,
}: {
  actuals: Actuals;
  language: Language;
  t: CvpText;
}) {
  const asked: CvpActualsRequestDto | undefined = actuals.variables;
  const data = actuals.data;
  if (actuals.isError)
    return (
      <MessageBar tone="danger" role="alert">
        {t("master.error")}
      </MessageBar>
    );
  if (!asked || !data) return null;
  if (data.status === "invalid")
    return (
      <MessageBar tone="danger" role="alert">
        {data.issues
          .map((issue) => issueText(issue, t, { accounts: asked.expenseAccounts }))
          .join(" ")}
      </MessageBar>
    );
  return (
    <MessageBar tone="success" role="status">
      {t("cvp.filled", {
        product: asked.product,
        month: asked.month,
        volume: cvpNumber(data.volume, language),
        revenue: cvpNumber(data.revenue, language),
        cost: cvpNumber(data.cost, language),
        currency: data.currency,
      })}
    </MessageBar>
  );
}
