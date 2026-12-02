import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type Dispatch, type SetStateAction, useState } from "react";
import type { FxSettingsDto } from "@erp/core/contracts/fx";
import type { AccountDto } from "@erp/core/contracts/master-data";
import type { FxRevaluationText } from "../ui/fx-revaluation-labels.ts";
import { Field } from "./field.tsx";
import { useAction } from "./use-action.ts";
import { AccountSelect, fits, useAccounts } from "./account-select.tsx";
import {
  type SettingsInput,
  fetchEffectiveSettings,
  keys,
  postSettings,
} from "./revaluation-api.ts";
import { Problem, fieldText, useFieldFocus } from "./revaluation-problem.tsx";

const accountFields = ["realizedGain", "realizedLoss", "unrealizedGain", "unrealizedLoss"] as const;
const fieldIds = ["effectiveFrom", ...accountFields] as const;
const id = (field: string) => `fxr-settings-${field}`;
type Draft = Partial<SettingsInput>;

/** The four accounts and the valid-from day; [Save] appends a revision (POST /fx-settings). */
function SettingsForm({
  t,
  input,
  setDraft,
  options,
  disabled,
  error,
  onSave,
}: {
  t: FxRevaluationText;
  input: SettingsInput;
  setDraft: Dispatch<SetStateAction<Draft>>;
  options: readonly AccountDto[];
  disabled: boolean;
  error: unknown;
  onSave: () => void;
}) {
  return (
    <form
      className="ui-form-grid"
      aria-labelledby="fxr-settings"
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
    >
      {accountFields.map((field) => (
        <AccountSelect
          key={field}
          t={t}
          id={id(field)}
          label={t(`fx.${field}`)}
          value={input[field]}
          error={fieldText(t, error, field)}
          options={options}
          disabled={disabled}
          onChange={(code) => setDraft((was) => ({ ...was, [field]: code }))}
        />
      ))}
      <Field
        id={id("effectiveFrom")}
        label={t("fx.validFrom")}
        error={fieldText(t, error, "effectiveFrom")}
      >
        {(aria) => (
          <input
            {...aria}
            type="date"
            required
            value={input.effectiveFrom}
            disabled={disabled}
            onChange={(event) => setDraft((was) => ({ ...was, effectiveFrom: event.target.value }))}
          />
        )}
      </Field>
      <div className="ui-form-actions">
        <button type="submit" className="btn btn-primary" disabled={disabled}>
          {t("fx.save")}
        </button>
      </div>
    </form>
  );
}

/** The form's values: what the user changed, else today's settings, else empty. */
const inputOf = (draft: Draft, current: FxSettingsDto | null, today: string): SettingsInput => ({
  effectiveFrom: draft.effectiveFrom ?? today,
  realizedGain: draft.realizedGain ?? current?.realizedGain ?? "",
  realizedLoss: draft.realizedLoss ?? current?.realizedLoss ?? "",
  unrealizedGain: draft.unrealizedGain ?? current?.unrealizedGain ?? "",
  unrealizedLoss: draft.unrealizedLoss ?? current?.unrealizedLoss ?? "",
});

/**
 * D821 13: the settings in effect today, else "none in effect today" and the form to add one.
 * A revision effective after today is never shown as current; a failed read (settings or the
 * accounts it offers) disables the form and offers [Retry].
 */
export function SettingsSection({
  t,
  company,
  today,
}: {
  t: FxRevaluationText;
  company: string;
  today: string;
}) {
  const client = useQueryClient();
  const key = keys.settings(company, today);
  const effective = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => fetchEffectiveSettings(company, today, signal),
  });
  const accounts = useAccounts(company);
  const [draft, setDraft] = useState<Draft>({});
  const [saved, setSaved] = useState<FxSettingsDto | null>(null);
  const current = effective.data ?? null;
  const input = inputOf(draft, current, today);
  const { busy, failure, act } = useAction();
  const save = () =>
    act(
      () => postSettings(company, input),
      (row) => {
        setSaved(row);
        setDraft({});
        void client.invalidateQueries({ queryKey: key });
      },
    );
  useFieldFocus(failure, "fxr-settings");
  return (
    <section aria-labelledby="fxr-settings">
      <h2 id="fxr-settings">{t("fx.settings")}</h2>
      {effective.isPending && <p role="status">{t("master.loading")}</p>}
      {effective.isError && (
        <Problem t={t} error={effective.error} company={company} onRetry={effective.refetch} />
      )}
      {effective.isSuccess && (
        <p>{current ? t("fx.settings.current", current) : t("fx.settings.none")}</p>
      )}
      {accounts.isError && (
        <Problem t={t} error={accounts.error} company={company} onRetry={accounts.refetch} />
      )}
      {saved && <p role="status">{t("fx.settings.saved", saved)}</p>}
      <SettingsForm
        t={t}
        input={input}
        setDraft={setDraft}
        options={(accounts.data ?? []).filter(fits.profitAndLoss)}
        disabled={!effective.isSuccess || !accounts.isSuccess || busy}
        error={failure}
        onSave={save}
      />
      <Problem t={t} error={failure} company={company} fields={fieldIds} onRetry={save} />
    </section>
  );
}
