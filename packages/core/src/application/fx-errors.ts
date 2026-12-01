import { DomainError, type DomainErrorCode, type FxFieldIssue } from "@erp/core/domain";

// fx design §4, §6.3, §6.5, §7.3: the error codes FX-02 and FX-04 name; HTTP returns them as params.reason.
const reasons = {
  FX_CURRENCY_UNKNOWN: { code: "INVALID_INPUT", path: "currency", rule: "currencyUnknown" },
  FX_RATE_MISSING: { code: "NOT_FOUND", path: "date", rule: "rateMissing" },
  FX_POLICY_MISSING: { code: "NOT_FOUND", path: "company", rule: "policyMissing" },
  FX_ACCOUNT_IN_USE: { code: "CONFLICT", path: "account", rule: "accountInUse" },
  FX_SETTINGS_BACKDATED: { code: "CONFLICT", path: "effectiveFrom", rule: "settingsBackdated" },
  FX_ITEM_SOURCE_MISSING: { code: "CONFLICT", path: "item", rule: "itemSourceMissing" },
  FX_RATE_STALE: { code: "CONFLICT", path: "rate", rule: "rateStale" },
  FX_REPORT_CURRENCY_LIMIT: { code: "CONFLICT", path: "totals", rule: "currencyLimit" },
  FX_AMOUNT_ZERO: { code: "INVALID_INPUT", path: "lines", rule: "amountZero" },
  FX_CASH_CURRENCY: { code: "INVALID_INPUT", path: "cashAccount", rule: "cashCurrency" },
  FX_REVALUATION_DUPLICATE: {
    code: "CONFLICT",
    path: "revaluationDate",
    rule: "revaluationDuplicate",
  },
  FX_REVALUATION_NOT_LATEST: {
    code: "CONFLICT",
    path: "revaluationDate",
    rule: "revaluationNotLatest",
  },
  FX_REVALUATION_IN_USE: { code: "CONFLICT", path: "run", rule: "revaluationInUse" },
  FX_SETTLEMENT_BEFORE_REVALUATION: {
    code: "CONFLICT",
    path: "date",
    rule: "settlementBeforeRevaluation",
  },
} as const satisfies Record<
  string,
  { code: DomainErrorCode; path: string; rule: FxFieldIssue["rule"] }
>;
export type FxReason = keyof typeof reasons;

/** A named FX rejection: an `fx` issue plus the reason code HTTP passes on. */
export class FxError extends DomainError {
  readonly reason: FxReason;
  readonly params: Readonly<Record<string, string>>;
  constructor(reason: FxReason, params: Readonly<Record<string, string>> = {}) {
    const { code, path, rule } = reasons[reason];
    super(code, { scope: "fx", path, rule });
    this.reason = reason;
    this.params = params;
    this.name = "FxError";
  }
}

/** INVALID_INPUT on one field (no reason code). */
export function fxFieldError(path: string, rule: FxFieldIssue["rule"] = "format"): DomainError {
  return new DomainError("INVALID_INPUT", { scope: "fx", path, rule });
}

/** Throws a `format` error on `path` unless `valid`. */
export function ensure(valid: boolean, path: string): void {
  if (!valid) throw fxFieldError(path);
}

/** A real calendar day `YYYY-MM-DD`. */
export function isDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}
