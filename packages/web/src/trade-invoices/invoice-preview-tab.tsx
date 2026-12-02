import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { TradeInvoicePreviewDto } from "@erp/core/contracts/trade-documents";
import type { Language } from "../ui/index.ts";
import { FastTab } from "../ui/components/index.tsx";
import type { T } from "./invoice-model.ts";
import { InvoiceFxSummary } from "../trade-fx/fx-lazy.tsx";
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
  return (
    <FastTab id="tinv-preview" title={t("tinv.previewTitle")} summary={t("tinv.previewSummary")}>
      <PreviewPanel preview={preview} money={money} ledger={ledger} language={language} t={t} />
      {/* FX-08b design decision 5: a foreign invoice also shows its accounting-currency totals. */}
      {preview.fx && (
        <InvoiceFxSummary fx={preview.fx} company={company} language={language} t={t} />
      )}
    </FastTab>
  );
}
