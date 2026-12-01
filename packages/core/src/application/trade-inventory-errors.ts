import { DomainError, type TradeDocumentIssue } from "@erp/core/domain";
import { INSUFFICIENT_STOCK } from "../domain/inventory-fifo.ts";
import { INVENTORY_RETURN_LAYER_SHORT } from "../domain/inventory-returns.ts";

// design/inventory-design.md §5, §15: the inventory error codes; HTTP returns them as params.reason.
export const INVENTORY_DATE_ORDER = "INVENTORY_DATE_ORDER";
export const INVENTORY_CANCEL_ORDER = "INVENTORY_CANCEL_ORDER";
export const INVENTORY_CREDIT_UNSUPPORTED = "INVENTORY_CREDIT_UNSUPPORTED";
export { INVENTORY_RETURN_LAYER_SHORT };
// §16 (INV-17a, D803): the stocktake rejections.
export const INVENTORY_COUNT_STATE = "INVENTORY_COUNT_STATE";
export const INVENTORY_COUNT_PRODUCT_INVALID = "INVENTORY_COUNT_PRODUCT_INVALID";
export const INVENTORY_COUNT_BOOK_CHANGED = "INVENTORY_COUNT_BOOK_CHANGED";
export const INVENTORY_COUNT_ACCOUNT_MISSING = "INVENTORY_COUNT_ACCOUNT_MISSING";
export const INVENTORY_COUNT_COST_MISSING = "INVENTORY_COUNT_COST_MISSING";
export const INVENTORY_COUNT_JOURNAL_TOO_LARGE = "INVENTORY_COUNT_JOURNAL_TOO_LARGE";

const issueRules = {
  [INVENTORY_DATE_ORDER]: "inventoryDateOrder",
  [INVENTORY_CANCEL_ORDER]: "inventoryCancelOrder",
  [INVENTORY_CREDIT_UNSUPPORTED]: "inventoryCreditUnsupported",
  [INSUFFICIENT_STOCK]: "inventoryInsufficientStock",
  [INVENTORY_RETURN_LAYER_SHORT]: "inventoryReturnLayerShort",
  [INVENTORY_COUNT_STATE]: "inventoryCountState",
  [INVENTORY_COUNT_PRODUCT_INVALID]: "inventoryCountProductInvalid",
  [INVENTORY_COUNT_BOOK_CHANGED]: "inventoryCountBookChanged",
  [INVENTORY_COUNT_ACCOUNT_MISSING]: "inventoryCountAccountMissing",
  [INVENTORY_COUNT_COST_MISSING]: "inventoryCountCostMissing",
  [INVENTORY_COUNT_JOURNAL_TOO_LARGE]: "inventoryCountJournalTooLarge",
} as const satisfies Record<string, TradeDocumentIssue["rule"]>;
export type TradeInventoryReason = keyof typeof issueRules;

/** An inventory rule rejection: a `tradeDocument` issue plus the values the message needs. */
export class TradeInventoryError extends DomainError {
  readonly reason: TradeInventoryReason;
  readonly params: Readonly<Record<string, string>>;
  constructor(
    reason: TradeInventoryReason,
    path: string,
    params: Readonly<Record<string, string>> = {},
  ) {
    super("INVALID_INPUT", { scope: "tradeDocument", path, rule: issueRules[reason] });
    this.reason = reason;
    this.params = params;
    this.name = "TradeInventoryError";
  }
}
