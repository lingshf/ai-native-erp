// AI-16 (D1008): the saved order's ✦ button, lazily loaded by `OrderView` so the trade-orders
// route adds no first-screen preload entry (D454).
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { Language } from "../ui/index.ts";

const labels = { zh: "AI 解读这张订单", en: "Interpret this order" } as const;

type Props = {
  company: string;
  orderId: string;
  orderDate: string;
  teaching: boolean;
  language: Language;
};

export default function OrderInterpretButton({
  company,
  orderId,
  orderDate,
  teaching,
  language,
}: Props) {
  return (
    <InterpretButton
      target={{ company, month: orderDate.slice(0, 7), scope: { kind: "tradeOrder", orderId } }}
      teaching={teaching}
      language={language}
      label={labels[language]}
    />
  );
}
