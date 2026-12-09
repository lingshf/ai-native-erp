// AI-24 (D1079 ③): the adjustment preview's ✦ button, lazily loaded by `ActionResultTab` so the
// adjustments route adds no first-screen preload entry (D454) and `InterpretButton` stays shared.
import type { TradeActionCommandDto } from "@erp/core/contracts/trade-documents";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { Language } from "../ui/index.ts";

const labels = { zh: "解读这项调整", en: "Explain this adjustment" } as const;

type Props = {
  command: TradeActionCommandDto;
  fingerprint: string;
  teaching: boolean;
  language: Language;
};

export default function ActionInterpretButton({ command, fingerprint, teaching, language }: Props) {
  return (
    <InterpretButton
      target={{
        company: command.company,
        month: command.accountingDate.slice(0, 7),
        scope: { kind: "tradeAction", command, fingerprint },
      }}
      teaching={teaching}
      language={language}
      label={labels[language]}
    />
  );
}
