import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { TradeInvoicePreviewDto } from "@erp/core/contracts/trade-documents";
import type { Language } from "../ui/index.ts";
import { FastTab } from "../ui/components/index.tsx";
import { detailLabel } from "../ui/trade-invoice-detail-labels.ts";
import type { T } from "./invoice-model.ts";
import { InvoiceFxSummary } from "./invoice-fx-summary.tsx";
import { PreviewPanel } from "./preview-panel.tsx";

export function InvoicePreviewTab({
  t,
  preview,
  money,
  ledger,
  company,
  language,
}: {
  t: T;
  preview: TradeInvoicePreviewDto;
  money: (value: number) => string;
  ledger: (value: number) => string;
  company: Pick<CompanyDto, "currency" | "scale">;
  language: Language;
}) {
  // FX-08b design decision 5: a foreign invoice also shows the server's accounting-currency totals.
  const fxText = (key: "tinv.fx.accounting" | "tinv.net" | "tinv.tax" | "tinv.gross") =>
    key === "tinv.fx.accounting" ? detailLabel(language, key) : t(key);
  return (
    <FastTab id="tinv-preview" title={t("tinv.previewTitle")} summary={t("tinv.previewSummary")}>
      <PreviewPanel preview={preview} money={money} ledger={ledger} language={language} t={t} />
      {preview.fx && (
        <InvoiceFxSummary fx={preview.fx} company={company} language={language} t={fxText} />
      )}
    </FastTab>
  );
}
