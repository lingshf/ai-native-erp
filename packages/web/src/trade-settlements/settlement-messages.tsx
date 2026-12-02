import type { TradeSettlementReceiptDto } from "@erp/core/contracts/trade-documents";
import { MessageBar } from "../ui/components/index.tsx";
import type { Language } from "../ui/index.ts";
import { FxProblemBar } from "../trade-fx/fx-problem-text.tsx";
import type { SettlementError, T } from "./settlement-model.ts";

type ErrorBarsProps = {
  language: Language;
  company: string;
  messages: (SettlementError | false | null)[];
};

export function SettlementErrorBars({ language, company, messages }: ErrorBarsProps) {
  return messages.map((message) =>
    typeof message === "object" && message ? (
      <FxProblemBar key="fx" language={language} company={company} problem={message.fx} />
    ) : (
      message && (
        <MessageBar key={message} tone="danger" role="alert">
          {message}
        </MessageBar>
      )
    ),
  );
}

type SettlementUncertainBarProps = {
  t: T;
  retryDisabled: boolean;
  onRetry: () => Promise<void>;
};

export function SettlementUncertainBar({ t, retryDisabled, onRetry }: SettlementUncertainBarProps) {
  return (
    <MessageBar tone="warning" role="alert">
      <p>{t("tinv.uncertain")}</p>
      <button
        type="button"
        className="btn btn-secondary"
        disabled={retryDisabled}
        onClick={() => void onRetry()}
      >
        {t("tinv.retryConfirm")}
      </button>
    </MessageBar>
  );
}

export function SettlementReceiptBar({ t, receipt }: { t: T; receipt: TradeSettlementReceiptDto }) {
  return (
    <MessageBar tone="success" role="status">
      {t("tset.posted")} {receipt.sourceRef} · {receipt.journalIds.join(", ")}
    </MessageBar>
  );
}
