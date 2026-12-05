import type { ActivityCostingIssueCode } from "@erp/core/contracts/activity-costing";
import type { ActivityCostingText } from "./activity-costing-labels.ts";

/**
 * FAMA-15 (D923 AC3): one input of the product or activity table, with the problems of its spot
 * right below it, read out by `role="alert"`. Names take text; every other field takes a decimal.
 */
export function ActivityCostingCell({
  id,
  label,
  value,
  codes,
  decimal = true,
  t,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  codes: readonly (ActivityCostingIssueCode | undefined)[];
  decimal?: boolean;
  t: ActivityCostingText;
  onChange: (value: string) => void;
}) {
  const shown = codes.filter((code) => code !== undefined);
  const issueId = `${id}-issue`;
  return (
    <>
      <input
        id={id}
        aria-label={label}
        inputMode={decimal ? "decimal" : "text"}
        required
        aria-invalid={shown.length ? true : undefined}
        aria-describedby={shown.length ? issueId : undefined}
        value={value}
        onChange={(event) => onChange(decimal ? event.target.value.trim() : event.target.value)}
      />
      {shown.length > 0 && (
        <span id={issueId} className="ui-error-text" role="alert">
          {shown.map((code) => t(`activityCosting.issue.${code}` as const)).join(" ")}
        </span>
      )}
    </>
  );
}
