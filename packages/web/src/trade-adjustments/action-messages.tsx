import type { ReactNode } from "react";
import type { TradeActionReceiptDto } from "@erp/core/contracts/trade-documents";
import { MessageBar } from "../ui/components/index.tsx";
import type { T } from "./action-draft.ts";

// Storage, open-item and request failures, in that order; each slot shows at most one bar.
export function ActionErrors({ texts }: { texts: ReactNode[] }) {
  return texts.map(
    (text, slot) =>
      text && (
        // biome-ignore lint/suspicious/noArrayIndexKey: Each slot is a fixed failure source.
        <MessageBar key={slot} tone="danger" role="alert">
          {text}
        </MessageBar>
      ),
  );
}

export function UncertainBar({
  t,
  disabled,
  onRetry,
}: {
  t: T;
  disabled: boolean;
  onRetry: () => void;
}) {
  return (
    <MessageBar tone="warning" role="alert">
      <p>{t("tinv.uncertain")}</p>
      <button type="button" className="btn btn-secondary" disabled={disabled} onClick={onRetry}>
        {t("tinv.retryConfirm")}
      </button>
    </MessageBar>
  );
}

export function ReceiptBar({ t, receipt }: { t: T; receipt: TradeActionReceiptDto }) {
  return (
    <MessageBar tone="success" role="status">
      {t("tadj.posted")} {receipt.sourceRef} · {receipt.journalIds.join(", ")}
    </MessageBar>
  );
}
