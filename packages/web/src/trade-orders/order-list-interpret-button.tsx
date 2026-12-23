// AI-19 (D1026): the order list's ✦ button, lazily loaded by `OrderList` so the orders route only
// adds the entry (D454). It sends the applied filters from the address, never the unapplied
// inputs, and only the keys that are set.
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { OrderFilter } from "../trade-order-link.ts";
import type { Language } from "../ui/index.ts";
import { thisMonth } from "../ui/this-month.ts";

const labels = { zh: "AI 解读当前列表", en: "Interpret this list" } as const;

type Props = {
  company: string;
  filter: OrderFilter;
  teaching: boolean;
  language: Language;
};

/** The protocol month: the filter's last month, otherwise this month. */
const listMonth = (filter: OrderFilter) => (filter.to ? filter.to.slice(0, 7) : thisMonth());

export default function OrderListInterpretButton({ company, filter, teaching, language }: Props) {
  const scope = {
    kind: "tradeOrderList" as const,
    ...(filter.party && { party: filter.party }),
    ...(filter.side && { side: filter.side }),
    ...(filter.from && { from: filter.from }),
    ...(filter.to && { to: filter.to }),
    ...(filter.invoicing && { invoicing: filter.invoicing }),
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
