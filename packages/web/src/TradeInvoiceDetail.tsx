import { lazy, Suspense } from "react";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Preferences } from "./ui/index.ts";
import { MessageBar } from "./ui/components/index.tsx";
import { useInvoiceDetailDialog } from "./trade-invoices/use-invoice-detail-dialog.ts";
import { invoiceDetailT, type InvoiceDetailT } from "./trade-invoices/invoice-detail-text.ts";
import { useInvoiceDetail } from "./trade-invoices/use-invoice-detail.ts";
import { InvoiceDetailBody } from "./trade-invoices/invoice-detail-body.tsx";

const AiDrafted = lazy(() => import("./ai-drafted.tsx"));
const InvoiceInterpretButton = lazy(() => import("./trade-invoices/invoice-interpret-button.tsx"));

// TINV-06: read-only modal whose dialog behavior lives in useInvoiceDetailDialog, so the invoice
// page does not import Journals.tsx or journals.css. It never touches the address, history or
// the leave guard.
export function TradeInvoiceDetail({
  company,
  documentId,
  externalNo,
  preferences,
  close,
}: {
  company: CompanyDto;
  documentId: string;
  // Unknown for a deep link to an invoice that is not in the loaded rows (TINV-07).
  externalNo: string | undefined;
  preferences: Preferences;
  close: () => void;
}) {
  const t = invoiceDetailT(preferences.language);
  const dialog = useInvoiceDetailDialog(close);
  const { detail, wellFormed, notFound, code } = useInvoiceDetail(company, documentId);
  const number = externalNo ?? (detail.isSuccess ? detail.data.document.externalNo : undefined);
  const title =
    number === undefined ? t("tinv.detail.title") : `${t("tinv.detail.title")} · ${number}`;
  return (
    <dialog aria-modal="true" aria-label={title} className="tinv-detail" {...dialog}>
      <header className="tinv-detail-head">
        <h3>{title}</h3>
        {detail.data?.aiFilled && (
          <Suspense fallback={null}>
            <AiDrafted language={preferences.language} />
          </Suspense>
        )}
        {detail.isSuccess && (
          <Suspense fallback={null}>
            <InvoiceInterpretButton
              company={company.code}
              documentId={documentId}
              accountingDate={detail.data.document.accountingDate}
              teaching={preferences.teaching}
              language={preferences.language}
            />
          </Suspense>
        )}
        <button type="button" className="btn btn-secondary" onClick={close}>
          {t("tinv.detail.close")}
        </button>
      </header>
      {wellFormed && detail.isPending && <p role="status">{t("tinv.detail.loading")}</p>}
      {(detail.isError || !wellFormed) && (
        <DetailFailure notFound={notFound} code={code} retry={() => void detail.refetch()} t={t} />
      )}
      {detail.isSuccess && (
        <InvoiceDetailBody value={detail.data} company={company} preferences={preferences} t={t} />
      )}
    </dialog>
  );
}

/** Not found has no [Retry]; any other failure shows its problem code when there is one. */
function DetailFailure({
  notFound,
  code,
  retry,
  t,
}: {
  notFound: boolean;
  code: string | undefined;
  retry: () => void;
  t: InvoiceDetailT;
}) {
  return (
    <MessageBar tone="danger" role="alert">
      <p>
        {t(notFound ? "tinv.detail.notFound" : "tinv.detail.error")}
        {!notFound && code ? ` (${code})` : ""}
      </p>
      {!notFound && (
        <button type="button" className="btn btn-secondary" onClick={retry}>
          {t("master.retry")}
        </button>
      )}
    </MessageBar>
  );
}
