import { isBadDebtAllowanceSignedField } from "@erp/core/contracts/bad-debt-allowance";
import type {
  BadDebtAllowanceField,
  BadDebtAllowanceIssueCode,
  BadDebtBucket,
} from "@erp/core/contracts/bad-debt-allowance";
import { useFocusAfterChange } from "../ui/use-focus-after-change.ts";
import type { BadDebtAllowanceKey, BadDebtAllowanceText } from "./bad-debt-allowance-labels.ts";
import { type BadDebtAllowanceState, issueSpot } from "./use-bad-debt-allowance.ts";

type Props = { state: BadDebtAllowanceState; t: BadDebtAllowanceText };

/** The message for a field's problem; the range and the sign rule differ by field. */
function issueKey(
  field: BadDebtAllowanceField,
  code: BadDebtAllowanceIssueCode,
): BadDebtAllowanceKey {
  if (field === "label" || code === "invalid_label") return "badDebt.issue.invalid_label";
  if (code === "too_large") return `badDebt.issue.too_large.${field}`;
  if (isBadDebtAllowanceSignedField(field)) return "badDebt.issue.invalid_signed";
  return `badDebt.issue.${code}`;
}

/** One input with its problem right below it, read out by `role="alert"` (D944 AC). */
function Field({
  id,
  label,
  field,
  value,
  code,
  t,
  onChange,
}: {
  id: string;
  label: string;
  field: BadDebtAllowanceField;
  value: string;
  code: BadDebtAllowanceIssueCode | undefined;
  t: BadDebtAllowanceText;
  onChange: (value: string) => void;
}) {
  const issueId = `${id}-issue`;
  return (
    <>
      <input
        id={id}
        aria-label={label}
        inputMode={field === "label" || isBadDebtAllowanceSignedField(field) ? "text" : "decimal"}
        required
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? issueId : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {code && (
        <span id={issueId} className="ui-error-text" role="alert">
          {t(issueKey(field, code))}
        </span>
      )}
    </>
  );
}

/** The allowance before adjustment; a debit balance is entered as a negative number. */
export function ExistingField({ state, t }: Props) {
  const id = "bad-debt-existingAllowance";
  return (
    <div className="bad-debt-existing">
      <label htmlFor={id}>{t("badDebt.existingAllowance")}</label>
      <Field
        id={id}
        label={t("badDebt.existingAllowance")}
        field="existingAllowance"
        value={state.inputs.existingAllowance}
        code={state.issues.get(issueSpot("existingAllowance"))}
        t={t}
        onChange={state.setExisting}
      />
      <p className="bad-debt-note">{t("badDebt.existingNote")}</p>
    </div>
  );
}

const bucketFields = ["label", "balance", "rate"] as const;

/** One ageing bucket: its name, balance and loss rate, and the button that removes it. */
function BucketRow({
  bucket,
  index,
  state,
  t,
  onRemove,
}: Props & { bucket: BadDebtBucket; index: number; onRemove: () => void }) {
  const row = t("badDebt.rowN", { row: index + 1 });
  return (
    <tr>
      {bucketFields.map((field) => (
        <td key={field} className={field === "label" ? undefined : "num"}>
          <Field
            id={`bad-debt-${index + 1}-${field}`}
            label={t("badDebt.fieldOf", { row, field: t(`badDebt.${field}`) })}
            field={field}
            value={bucket[field]}
            code={state.issues.get(issueSpot(field, index + 1))}
            t={t}
            onChange={(value) => state.setBucket(index, field, value)}
          />
        </td>
      ))}
      <td>
        <button
          type="button"
          className="btn btn-secondary"
          aria-label={t("badDebt.removeRow", { row })}
          onClick={onRemove}
        >
          {t("badDebt.remove")}
        </button>
      </td>
    </tr>
  );
}

/** FAMA-18 (D944): the ageing buckets, the add button and the bucket-count problem. */
export function BucketTable({ state, t }: Props) {
  const count = state.inputs.buckets.length;
  const { add, focusNewRow, focusAdd } = useFocusAfterChange(count, "bad-debt", "label");
  const countIssue = state.issues.get(issueSpot());
  return (
    <div className="bad-debt-buckets">
      <div className="grid-wrap scroll-hint">
        <table className="grid bad-debt-table">
          <caption>{t("badDebt.buckets")}</caption>
          <thead>
            <tr>
              {bucketFields.map((field) => (
                <th key={field} scope="col" className={field === "label" ? undefined : "num"}>
                  {t(`badDebt.${field}`)}
                </th>
              ))}
              <th scope="col">
                <span className="visually-hidden">{t("badDebt.actions")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {state.inputs.buckets.map((bucket, index) => (
              <BucketRow
                // biome-ignore lint/suspicious/noArrayIndexKey: a row is its position; values are controlled.
                key={index}
                {...{ bucket, index, state, t }}
                onRemove={() => {
                  focusAdd();
                  state.removeBucket(index);
                }}
              />
            ))}
          </tbody>
        </table>
      </div>
      <div className="ui-form-actions">
        <button
          ref={add}
          type="button"
          className="btn btn-secondary"
          disabled={!state.canAdd}
          onClick={() => {
            focusNewRow();
            state.addBucket();
          }}
        >
          {t("badDebt.addRow")}
        </button>
        {!state.canAdd && <span className="bad-debt-note">{t("badDebt.maxRows")}</span>}
        {countIssue && (
          <span className="ui-error-text" role="alert">
            {t("badDebt.issue.buckets_out_of_range")}
          </span>
        )}
      </div>
    </div>
  );
}
