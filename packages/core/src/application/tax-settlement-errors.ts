import {
  DomainError,
  type DomainErrorCode,
  TAX_PAYMENT_EXCEEDS,
  TAX_SETTLEMENT_TOO_LARGE,
  type TaxSettlementIssue,
} from "@erp/core/domain";

// Tax design §4: the tax settlement error codes; HTTP returns them as params.reason.
export const TAX_SETTLEMENT_ACCOUNT_MISSING = "TAX_SETTLEMENT_ACCOUNT_MISSING";
export const TAX_SETTLEMENT_ACCOUNT_INVALID = "TAX_SETTLEMENT_ACCOUNT_INVALID";
export const TAX_SETTLEMENT_SETTINGS_LOCKED = "TAX_SETTLEMENT_SETTINGS_LOCKED";
export const TAX_SETTLEMENT_DATE = "TAX_SETTLEMENT_DATE";
export const TAX_SETTLEMENT_STALE = "TAX_SETTLEMENT_STALE";
export const TAX_POSITION_NOT_LATEST = "TAX_POSITION_NOT_LATEST";
export const TAX_POSITION_SETTINGS_BOUNDARY = "TAX_POSITION_SETTINGS_BOUNDARY";

interface ReasonIssue {
  readonly code: DomainErrorCode;
  readonly path: string;
  readonly rule: TaxSettlementIssue["rule"];
}
const reasonIssues = {
  [TAX_SETTLEMENT_ACCOUNT_MISSING]: { code: "CONFLICT", path: "settings", rule: "accountMissing" },
  [TAX_SETTLEMENT_ACCOUNT_INVALID]: {
    code: "INVALID_INPUT",
    path: "settlementAccount",
    rule: "accountInvalid",
  },
  [TAX_SETTLEMENT_SETTINGS_LOCKED]: { code: "CONFLICT", path: "settings", rule: "settingsLocked" },
  [TAX_SETTLEMENT_DATE]: { code: "INVALID_INPUT", path: "accountingDate", rule: "date" },
  [TAX_SETTLEMENT_TOO_LARGE]: { code: "INVALID_INPUT", path: "taxPeriod", rule: "tooLarge" },
  [TAX_SETTLEMENT_STALE]: { code: "CONFLICT", path: "fingerprint", rule: "stale" },
  [TAX_PAYMENT_EXCEEDS]: { code: "CONFLICT", path: "amountMinor", rule: "paymentExceeds" },
  [TAX_POSITION_NOT_LATEST]: { code: "CONFLICT", path: "eventId", rule: "notLatest" },
  [TAX_POSITION_SETTINGS_BOUNDARY]: { code: "CONFLICT", path: "eventId", rule: "settingsBoundary" },
} as const satisfies Record<string, ReasonIssue>;
export type TaxSettlementReason = keyof typeof reasonIssues;

/** A tax settlement rule rejection: a `taxSettlement` issue plus the values the message needs. */
export class TaxSettlementError extends DomainError {
  readonly reason: TaxSettlementReason;
  readonly params: Readonly<Record<string, string>>;
  constructor(
    reason: TaxSettlementReason,
    params: Readonly<Record<string, string>> = {},
    path: string = reasonIssues[reason].path,
  ) {
    const { code, rule } = reasonIssues[reason];
    super(code, { scope: "taxSettlement", path, rule });
    this.reason = reason;
    this.params = params;
    this.name = "TaxSettlementError";
  }
}

/** A request field that fails its shape before any rule runs. */
export function taxShapeError(path: string): never {
  throw new DomainError("INVALID_INPUT", { scope: "taxSettlement", path, rule: "shape" });
}
