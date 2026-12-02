import { type FormEvent, useState } from "react";
import type { SegmentsDto } from "@erp/core/contracts/management-segments";
import { FastTab } from "../ui/components/index.tsx";
import type { Language } from "../ui/labels.ts";
import { AllocationAnswer } from "./allocation-answer.tsx";
import { ListMore } from "./list-more.tsx";
import type { SegmentsText } from "./segments-labels.ts";
import { type SegmentOptions, useAllocation } from "./use-segments.ts";

type FormProps = {
  company: string;
  month: string;
  report: SegmentsDto;
  options: SegmentOptions;
  language: Language;
  t: SegmentsText;
};

/**
 * FAMA-06 (D862): source department, expense account and one driver per target, then an unsaved
 * journal candidate. Any change clears the last answer, which is labelled by the request it
 * answered. Deactivated values are not offered; the server still checks every reference.
 */
export function AllocationForm({ company, month, report, options, language, t }: FormProps) {
  const allocation = useAllocation();
  const values = report.columns.filter((column) => column.active);
  const [account, setAccount] = useState("");
  const [source, setSource] = useState("");
  const [drivers, setDrivers] = useState<Readonly<Record<string, string>>>({});
  const chosenAccount = account || options.accounts[0]?.code || "";
  const chosenSource = source || values[0]?.code || "";
  const targets = values
    .filter((value) => value.code !== chosenSource && (drivers[value.code] ?? "").trim() !== "")
    .map((value) => ({ value: value.code, driver: (drivers[value.code] ?? "").trim() }));
  const changed =
    <V,>(set: (value: V) => void) =>
    (value: V) => {
      allocation.reset();
      set(value);
    };
  function submit(event: FormEvent) {
    event.preventDefault();
    allocation.mutate({
      company,
      month,
      account: chosenAccount,
      dimension: report.dimension.code,
      source: chosenSource,
      targets,
      language,
    });
  }
  const setDriver = changed((next: readonly [string, string]) =>
    setDrivers((current) => ({ ...current, [next[0]]: next[1] })),
  );
  return (
    <FastTab id="segments-allocation" title={t("seg.allocate")}>
      <form onSubmit={submit}>
        <p className="ui-hint">{t("seg.allocateHint")}</p>
        <AllocationFields
          options={options}
          values={values}
          disabled={allocation.isPending}
          account={chosenAccount}
          setAccount={changed(setAccount)}
          source={chosenSource}
          setSource={changed(setSource)}
          drivers={drivers}
          setDriver={setDriver}
          t={t}
        />
        <div className="ui-form-actions">
          <button
            type="submit"
            className="btn btn-secondary"
            aria-describedby={targets.length < 2 ? "seg-need-targets" : undefined}
            disabled={allocation.isPending || !chosenAccount || targets.length < 2}
          >
            {allocation.isPending ? t("seg.proposing") : t("seg.propose")}
          </button>
          {targets.length < 2 && (
            <span id="seg-need-targets" className="ui-hint">
              {t("seg.needTargets")}
            </span>
          )}
        </div>
        <AllocationAnswer allocation={allocation} company={company} language={language} t={t} />
      </form>
    </FastTab>
  );
}

type FieldsProps = {
  options: SegmentOptions;
  values: SegmentsDto["columns"];
  disabled: boolean;
  account: string;
  setAccount: (account: string) => void;
  source: string;
  setSource: (source: string) => void;
  drivers: Readonly<Record<string, string>>;
  setDriver: (next: readonly [string, string]) => void;
  t: SegmentsText;
};

function AllocationFields(props: FieldsProps) {
  const { options, values, disabled, account, setAccount, source, setSource, t } = props;
  const listText = { failed: t("seg.listFailed"), retry: t("master.retry") };
  return (
    <fieldset className="ui-form-grid" disabled={disabled}>
      <div className="ui-field">
        <label htmlFor="seg-account">{t("seg.account")}</label>
        <select id="seg-account" value={account} onChange={(e) => setAccount(e.target.value)}>
          {options.accounts.map((item) => (
            <option key={item.code} value={item.code}>
              {item.code} · {item.name}
            </option>
          ))}
        </select>
        <ListMore list={options.moreAccounts} label={t("seg.moreAccounts")} text={listText} />
      </div>
      <div className="ui-field">
        <label htmlFor="seg-source">{t("seg.source")}</label>
        <select id="seg-source" value={source} onChange={(e) => setSource(e.target.value)}>
          {values.map((value) => (
            <option key={value.code} value={value.code}>
              {value.code} · {value.name}
            </option>
          ))}
        </select>
      </div>
      <fieldset className="ui-field ui-span-2 segments-drivers">
        <legend>{t("seg.targets")}</legend>
        {values
          .filter((value) => value.code !== source)
          .map((value) => (
            <label key={value.code}>
              <span>
                {value.code} · {value.name}
              </span>
              <input
                inputMode="decimal"
                aria-label={t("seg.driver", { value: value.code })}
                value={props.drivers[value.code] ?? ""}
                onChange={(e) => props.setDriver([value.code, e.target.value])}
              />
            </label>
          ))}
      </fieldset>
    </fieldset>
  );
}
