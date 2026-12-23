// AI-18 (D1021): the invoice list's ✦ button, lazily loaded by `InvoiceList` so the invoices route
// only adds the entry (D454). It sends the applied filters from the address, never the unapplied
// inputs, and only the keys that are set.
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { Language } from "../ui/index.ts";
import { thisMonth } from "../ui/this-month.ts";
import type { InvoiceFilter } from "./invoice-link.ts";

const labels = { zh: "AI 解读当前列表", en: "Interpret this list" } as const;

type Props = {
  company: string;
  filter: InvoiceFilter;
  teaching: boolean;
  language: Language;
};

/** The protocol month: the filter's last month, otherwise this month. */
const listMonth = (filter: InvoiceFilter) => (filter.to ? filter.to.slice(0, 7) : thisMonth());

export default function InvoiceListInterpretButton({ company, filter, teaching, language }: Props) {
  const scope = {
    kind: "tradeInvoiceList" as const,
    ...(filter.party && { party: filter.party }),
    ...(filter.side && { side: filter.side }),
    ...(filter.from && { from: filter.from }),
    ...(filter.to && { to: filter.to }),
  };
  return (
    <InterpretButton
      target={{ company, month: listMonth(filter), scope }}
      teaching={teaching}
      language={language}
      label={labels[language]}
    />
  );
}
