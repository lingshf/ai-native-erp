import type { VarianceAccountsDto, VarianceResultDto } from "@erp/core/contracts/variance";
import { MasterDataFailure } from "../master-data-client.ts";
import type { VarianceKey, VarianceText } from "./variance-labels.ts";

export type Role = keyof VarianceAccountsDto;
type Line = VarianceResultDto["lines"][number];
/** Messages for the top of the form, and those that belong next to one account select. */
export type VarianceIssues = { top: string[]; roles: Partial<Record<Role, string>> };

const varianceRules = [
  "units_not_positive",
  "input_not_positive",
  "too_many_decimals",
  "input_too_large",
  "amount_too_large",
  "rounds_to_zero",
  "duplicate_account",
] as const;
const journalRules = ["account", "manual", "period", "money", "balance"] as const;

function journalKey(messageKey: string): VarianceKey {
  if (messageKey.startsWith("api.error.dimensions.")) return "variance.journal.dimensions";
  const rule = journalRules.find((known) => messageKey === `api.error.journals.${known}`);
  return rule ? `variance.journal.${rule}` : "variance.journal.other";
}

/** The input or account a path names, in words, and the account select it belongs to. */
function subject(path: string, lines: readonly Line[], t: VarianceText) {
  const [head, key] = path.split(".");
  const role: Role | undefined =
    head === "accounts"
      ? (key as Role)
      : head === "lines" && key !== undefined
        ? lines[Number(key)]?.role
        : undefined;
  if (role) return { role, field: t(`variance.${role}`) };
  const field = head === "inputs" && key ? t(`variance.${key}` as VarianceKey) : path;
  return { role, field };
}

/**
 * A 400 from the endpoint in words. Variance rules carry `api.error.variance.*`; anything else is
 * the journal preview's own error, returned unchanged (D863): a line number is mapped back to the
 * account select through the entry layout, other paths stay at the top of the form.
 */
export function varianceIssues(
  error: unknown,
  lines: readonly Line[],
  t: VarianceText,
): VarianceIssues {
  const issues: VarianceIssues = { top: [], roles: {} };
  if (
    !(error instanceof MasterDataFailure) ||
    !error.detail ||
    error.detail.fieldErrors.length === 0
  ) {
    issues.top.push(t("master.error"));
    return issues;
  }
  for (const { path, messageKey } of error.detail.fieldErrors) {
    const { role, field } = subject(path, lines, t);
    const rule = varianceRules.find((known) => messageKey === `api.error.variance.${known}`);
    const text = t(rule ? `variance.rule.${rule}` : journalKey(messageKey), {
      field,
      rule: messageKey.split(".").at(-1) ?? messageKey,
    });
    if (role) issues.roles[role] = text;
    else issues.top.push(text);
  }
  return issues;
}
