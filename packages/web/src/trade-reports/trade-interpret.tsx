import type { AiInterpretRequestDto } from "@erp/core/contracts/ai-interpret";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { Preferences } from "../ui/index.ts";

const monthHint = { zh: "选择月份后可解读", en: "Pick a month to interpret" } as const;

/**
 * AI-06 (D864): the trade reports' "✦ AI interpretation" entry. Interpreting needs a month, so
 * without one the shared button is disabled (by its fieldset) and the reason is shown beside it.
 * Keyed by month and scope, so choosing another month or view starts a fresh panel.
 */
export function TradeInterpret({
  company,
  month,
  scope,
  preferences: { language, teaching },
}: {
  company: string;
  month: string;
  scope: AiInterpretRequestDto["scope"];
  preferences: Preferences;
}) {
  const hint = `trpt-interpret-${scope.kind}`;
  return (
    <fieldset
      className="trpt-interpret"
      disabled={!month}
      aria-describedby={month ? undefined : hint}
    >
      <InterpretButton
        key={`${month} ${JSON.stringify(scope)}`}
        target={{ company, month, scope }}
        teaching={teaching}
        language={language}
      />
      {!month && <span id={hint}>{monthHint[language]}</span>}
    </fieldset>
  );
}
