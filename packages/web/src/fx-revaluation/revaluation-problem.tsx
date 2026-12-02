import { useEffect } from "react";
import { Link } from "react-router-dom";
import { MessageBar } from "../ui/components/index.tsx";
import type { FxRevaluationKey, FxRevaluationText } from "../ui/fx-revaluation-labels.ts";
import { fieldIssueOf, paramsOf, reasonOf, statusOf } from "./revaluation-api.ts";

// FX-08c: what a refused request means on this page — one sentence with the next step (fx design §11.3).
type Explained = { key: FxRevaluationKey; path: string | null };
const reasons: Record<string, Explained> = {
  FX_POLICY_MISSING: { key: "fx.error.policyMissing", path: null },
  FX_SETTINGS_BACKDATED: { key: "fx.error.backdated", path: "effectiveFrom" },
  FX_ACCOUNT_IN_USE: { key: "fx.error.accountInUse", path: "account" },
  FX_CASH_CURRENCY: { key: "fx.error.cashCurrency", path: "currency" },
  FX_CURRENCY_UNKNOWN: { key: "fx.error.currencyUnknown", path: "currency" },
  FX_REVALUATION_DUPLICATE: { key: "fx.error.revaluationDuplicate", path: "revaluationDate" },
  FX_REVALUATION_NOT_LATEST: { key: "fx.error.notLatest", path: null },
  FX_REVALUATION_IN_USE: { key: "fx.error.inUse", path: null },
  FX_ITEM_SOURCE_MISSING: { key: "fx.error.sourceMissing", path: null },
  FX_RATE_STALE: { key: "fx.error.stale", path: null },
};
const rules: Record<string, FxRevaluationKey> = {
  accountUnknown: "fx.error.accountUnknown",
  controlAccount: "fx.error.controlAccount",
  profitAndLossAccount: "fx.error.profitAndLossAccount",
  distinctAccounts: "fx.error.distinctAccounts",
};

/** The named refusal, or null when only [Retry] can help (network, 5xx, unknown codes). */
export function explain(error: unknown): Explained | null {
  const reason = reasonOf(error);
  if (reason) return reasons[reason] ?? null;
  const issue = fieldIssueOf(error);
  if (issue) return { key: rules[issue.rule] ?? "fx.error.format", path: issue.path };
  return statusOf(error) === 409 ? { key: "fx.error.registered", path: null } : null;
}

/** The text beside field `path` when the failed write names it. */
export function fieldText(t: FxRevaluationText, error: unknown, path: string): string | null {
  const explained = explain(error);
  return explained?.path === path ? t(explained.key, paramsOf(error)) : null;
}

/** A refusal beside a field takes the focus to `<prefix>-<path>` (FX_SETTINGS_BACKDATED, D821 13). */
export function useFieldFocus(error: unknown, prefix: string) {
  const path = error ? explain(error)?.path : null;
  // biome-ignore lint/correctness/useExhaustiveDependencies: each new refusal moves the focus again, even to the same field.
  useEffect(() => {
    if (path) document.getElementById(`${prefix}-${path}`)?.focus();
  }, [error, path, prefix]);
}

/** A refusal not shown beside a field: its sentence, a rate link, or the failure and [Retry]. */
export function Problem({
  t,
  error,
  company,
  fields = [],
  onRetry,
}: {
  t: FxRevaluationText;
  error: unknown;
  company: string;
  fields?: readonly string[];
  onRetry: () => void;
}) {
  if (!error) return null;
  const explained = explain(error);
  if (explained?.path && fields.includes(explained.path)) return null;
  const params = paramsOf(error);
  if (reasonOf(error) === "FX_RATE_MISSING") {
    const { currency = "", date = "" } = params;
    const to = `/fx-rates?${new URLSearchParams({ company, type: "closing", currency, from: date })}`;
    return (
      <MessageBar tone="danger" role="alert">
        <p>{t("fx.rateMissing", { currency, date })}</p>
        <Link to={to}>{t("fx.goRates")}</Link>
      </MessageBar>
    );
  }
  return (
    <MessageBar tone="danger" role="alert">
      <p>{explained ? t(explained.key, params) : t("master.error")}</p>
      {!explained && (
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          {t("master.retry")}
        </button>
      )}
    </MessageBar>
  );
}
