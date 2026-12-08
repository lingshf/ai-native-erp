// AI-23 (D1072 ③): the settlement preview's ✦ button, lazily loaded by `SettlementResultTab` so the
// settlements route adds no first-screen preload entry (D454) and `InterpretButton` stays shared.
import type { TradeSettlementCommandDto } from "@erp/core/contracts/trade-documents";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { Language } from "../ui/index.ts";

const labels = { zh: "解读这笔核销", en: "Explain this settlement" } as const;

type Props = {
  command: TradeSettlementCommandDto;
  fingerprint: string;
  teaching: boolean;
  language: Language;
};

export default function SettlementInterpretButton({
  command,
  fingerprint,
  teaching,
  language,
}: Props) {
  return (
    <InterpretButton
      target={{
        company: command.company,
        month: command.accountingDate.slice(0, 7),
        scope: { kind: "tradeSettlement", command, fingerprint },
      }}
      teaching={teaching}
      language={language}
      label={labels[language]}
    />
  );
}
