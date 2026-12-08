// AI-21 (D1038): the invoice detail's ✦ button, lazily loaded by `TradeInvoiceDetail` so the
// invoices route adds no first-screen preload entry (D454) and `InterpretButton` keeps its minified
// export for every other importer.
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { Language } from "../ui/index.ts";

const labels = { zh: "AI 解读这张发票", en: "Interpret this invoice" } as const;

type Props = {
  company: string;
  documentId: string;
  accountingDate: string;
  teaching: boolean;
  language: Language;
};

export default function InvoiceInterpretButton({
  company,
  documentId,
  accountingDate,
  teaching,
  language,
}: Props) {
  return (
    <InterpretButton
      target={{
        company,
        month: accountingDate.slice(0, 7),
        scope: { kind: "tradeInvoice", documentId },
      }}
      teaching={teaching}
      language={language}
      label={labels[language]}
    />
  );
}
