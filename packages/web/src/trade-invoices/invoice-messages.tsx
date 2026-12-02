import type { TradeInvoiceReceiptDto } from "@erp/core/contracts/trade-documents";
import { MessageBar } from "../ui/components/index.tsx";
import type { Language } from "../ui/index.ts";
import { formatDecimal } from "../decimal-format.ts";
import { FxProblemText } from "../trade-fx/fx-problem-text.tsx";
import type { Failure, Pending, T } from "./invoice-model.ts";
import { InventoryReceiptLines } from "./inventory-receipt.tsx";
import { InventoryRejectionFacts, LocateFieldButton } from "./inventory-rejection-view.tsx";
import type { IntakeState } from "./use-invoice-entry.ts";

// Rejections whose path names an entry input on this page.
const locatable = new Set(["INVENTORY_DATE_ORDER", "INSUFFICIENT_STOCK"]);

const intakeTone = {
  loaded: "success",
  fullyInvoiced: "info",
  locked: "warning",
  notFound: "danger",
  failed: "danger",
} as const;
const statusIntakes = new Set<IntakeState["status"]>(["loaded", "fullyInvoiced"]);

export function InvoiceErrorBar({
  t,
  error,
  retry,
  pending,
  busy,
  onRetry,
  company,
  language,
}: {
  t: T;
  error: Failure;
  retry: boolean;
  pending: Pending | null;
  busy: boolean;
  onRetry: (request: Pending) => Promise<void>;
  company: string;
  language: Language;
}) {
  const { inventory, path, fx } = error;
  const notice = error.key === "tinv.uncertain" || fx?.reason === "FX_RATE_STALE";
  return (
    <MessageBar tone={notice ? "warning" : "danger"} role="alert">
      {fx ? (
        <FxProblemText language={language} company={company} problem={fx} />
      ) : (
        <p>
          {t(error.key)}
          {path ? ` (${path})` : ""}
        </p>
      )}
      {inventory && (
        <InventoryRejectionFacts
          t={t}
          rejection={inventory}
          company={company}
          quantity={(value) => formatDecimal(value, language)}
        />
      )}
      {inventory && path && locatable.has(inventory.reason) && (
        <LocateFieldButton t={t} path={path} />
      )}
      {retry && pending && (
        <button
          type="button"
          className="btn btn-secondary"
          disabled={busy}
          onClick={() => void onRetry(pending)}
        >
          {t("tinv.retryConfirm")}
        </button>
      )}
    </MessageBar>
  );
}

export function InvoiceReceiptBar({
  t,
  receipt,
  money,
  ledger,
  language,
}: {
  t: T;
  receipt: TradeInvoiceReceiptDto;
  money: (value: number) => string;
  /** Accounting-currency amounts (stock values). */
  ledger: (value: number) => string;
  language: Language;
}) {
  return (
    <MessageBar tone="success" role="status">
      <p>
        {t("tinv.posted")} {receipt.journalIds.join(", ")} · {money(receipt.gross)}
      </p>
      {receipt.inventory && (
        <InventoryReceiptLines t={t} plan={receipt.inventory} money={ledger} language={language} />
      )}
    </MessageBar>
  );
}

export function OrderIntakeBar({
  t,
  fromOrder,
  busy,
  onRetry,
}: {
  t: T;
  fromOrder: IntakeState;
  busy: boolean;
  onRetry: (orderId: string) => Promise<void>;
}) {
  return (
    <MessageBar
      tone={intakeTone[fromOrder.status]}
      role={statusIntakes.has(fromOrder.status) ? "status" : "alert"}
    >
      <p>
        {t(`tinv.fromOrder.${fromOrder.status}`)} · {fromOrder.orderId}
      </p>
      {fromOrder.status === "failed" && (
        <button
          type="button"
          className="btn btn-secondary"
          disabled={busy}
          onClick={() => void onRetry(fromOrder.orderId)}
        >
          {t("master.retry")}
        </button>
      )}
    </MessageBar>
  );
}
