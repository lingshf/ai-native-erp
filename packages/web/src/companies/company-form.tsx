import { type FormEvent, useState } from "react";
import { companyInputSchema, type CompanyDto } from "@erp/core/contracts/master-data";
import { FastTab, MessageBar } from "../ui/components/index.tsx";
import type { CompanyText } from "../ui/company-labels.ts";
import { type CompanyInput, failureText, useCreateCompany } from "./use-companies.ts";

const closeModes = companyInputSchema.shape.closeMode.options;
const blank = (): CompanyInput => ({
  code: "",
  name: "",
  currency: "CNY",
  scale: 2,
  year: new Date().getFullYear(),
  closeMode: "monthly-teaching",
  sandbox: false,
});
type Patch = (change: Partial<CompanyInput>) => void;

/** FAMA-02b (D842): the new-company form; the server's own conflicts are shown as they are. */
export function CompanyForm({
  t,
  created,
}: {
  t: CompanyText;
  created: (company: CompanyDto) => void;
}) {
  const [draft, setDraft] = useState(blank);
  const create = useCreateCompany();
  const patch: Patch = (change) => setDraft((current) => ({ ...current, ...change }));
  function submit(event: FormEvent) {
    event.preventDefault();
    create.mutate(draft, {
      onSuccess: (company) => {
        setDraft(blank());
        created(company);
      },
    });
  }
  return (
    <FastTab id="company-new" title={t("co.new")}>
      <form className="company-form" onSubmit={submit}>
        <fieldset className="ui-form-grid" disabled={create.isPending}>
          <TextFields draft={draft} patch={patch} t={t} />
          <NumberFields draft={draft} patch={patch} t={t} />
          <SandboxField draft={draft} patch={patch} t={t} />
        </fieldset>
        <div className="ui-form-actions">
          <button type="submit" className="btn btn-primary" disabled={create.isPending}>
            {create.isPending ? t("co.creating") : t("co.create")}
          </button>
        </div>
        {create.isError && (
          <MessageBar tone="danger" role="alert">
            {failureText(create.error, t)}
          </MessageBar>
        )}
        {create.isSuccess && (
          <MessageBar tone="success" role="status">
            {t("co.created", { code: create.data.code })}
          </MessageBar>
        )}
      </form>
    </FastTab>
  );
}

type FieldProps = { draft: CompanyInput; patch: Patch; t: CompanyText };

function TextFields({ draft, patch, t }: FieldProps) {
  return (
    <>
      <div className="ui-field">
        <label htmlFor="company-code">{t("co.code")}</label>
        <input
          id="company-code"
          value={draft.code}
          required
          maxLength={60}
          pattern="[A-Z0-9][A-Z0-9_.:\-]*"
          onChange={(event) => patch({ code: event.target.value.toUpperCase() })}
        />
      </div>
      <div className="ui-field ui-span-2">
        <label htmlFor="company-name">{t("co.name")}</label>
        <input
          id="company-name"
          value={draft.name}
          required
          maxLength={160}
          onChange={(event) => patch({ name: event.target.value })}
        />
      </div>
      <div className="ui-field">
        <label htmlFor="company-currency">{t("co.currency")}</label>
        <input
          id="company-currency"
          value={draft.currency}
          required
          pattern="[A-Z]{3}"
          maxLength={3}
          onChange={(event) => patch({ currency: event.target.value.toUpperCase() })}
        />
      </div>
    </>
  );
}

function NumberFields({ draft, patch, t }: FieldProps) {
  return (
    <>
      <div className="ui-field">
        <label htmlFor="company-scale">{t("co.scale")}</label>
        <input
          id="company-scale"
          type="number"
          min={0}
          max={4}
          required
          value={draft.scale}
          onChange={(event) => patch({ scale: event.target.valueAsNumber })}
        />
      </div>
      <div className="ui-field">
        <label htmlFor="company-year">{t("co.year")}</label>
        <input
          id="company-year"
          type="number"
          min={1900}
          max={9998}
          required
          value={draft.year}
          onChange={(event) => patch({ year: event.target.valueAsNumber })}
        />
      </div>
      <div className="ui-field">
        <label htmlFor="company-close-mode">{t("co.closeMode")}</label>
        <select
          id="company-close-mode"
          value={draft.closeMode}
          onChange={(event) =>
            patch({ closeMode: event.target.value as CompanyInput["closeMode"] })
          }
        >
          {closeModes.map((mode) => (
            <option key={mode} value={mode}>
              {t(`co.closeMode.${mode}`)}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}

function SandboxField({ draft, patch, t }: FieldProps) {
  return (
    <div className="ui-field ui-span-2">
      <label className="ui-check">
        <input
          type="checkbox"
          checked={draft.sandbox}
          aria-describedby="company-sandbox-hint"
          onChange={(event) => patch({ sandbox: event.target.checked })}
        />
        {t("co.sandboxField")}
      </label>
      <p id="company-sandbox-hint" className="ui-hint">
        {t("co.sandboxHint")}
      </p>
    </div>
  );
}
