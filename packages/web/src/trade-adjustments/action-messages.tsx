import type { ReactNode } from "react";
import type { TradeActionReceiptDto } from "@erp/core/contracts/trade-documents";
import { MessageBar } from "../ui/components/index.tsx";
import type { Language } from "../ui/index.ts";
import { FxProblemBar } from "../trade-fx/fx-problem-text.tsx";
import type { FxProblem } from "../trade-fx/fx-problem.ts";
import type { T } from "./action-draft.ts";
import type { ActionError } from "./use-action-entry.ts";

type ErrorsProps = { language: Language; company: string; texts: ReactNode[]; error: ActionError };
const isFx = (error: ActionError): error is { fx: FxProblem } =>
  typeof error === "object" && error !== null && "fx" in error;

// Storage, open-item and request failures, in that order; each slot shows at most one bar.
export function ActionErrors({ language, company, texts, error }: ErrorsProps) {
  const fx = isFx(error) ? error.fx : null;
  const request = isFx(error) ? null : error;
  return (
    <>
      {[...texts, request].map(
        (text, slot) =>
          text && (
            // biome-ignore lint/suspicious/noArrayIndexKey: Each slot is a fixed failure source.
            <MessageBar key={slot} tone="danger" role="alert">
              {text}
            </MessageBar>
          ),
      )}
      {fx && <FxProblemBar language={language} company={company} problem={fx} />}
    </>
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
