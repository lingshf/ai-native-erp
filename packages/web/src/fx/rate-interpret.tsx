import type { FxRateDto } from "@erp/core/contracts/fx";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { MessageBar } from "../ui/components/index.tsx";
import type { Language } from "../ui/index.ts";
import { rateInterpretWords } from "./rate-interpret-words.ts";
import type { RateInterpret } from "./use-rate-interpret.ts";

export type InterpretSettings = { teaching: boolean; language: Language };
type Props = { ai: RateInterpret; settings: InterpretSettings };

/** AI-28 (D1105 §5): one row's ✦; while another row's panel is open, or this one sends, it waits. */
export function RateInterpretCell({ ai, settings, row }: Props & { row: FxRateDto }) {
  const words = rateInterpretWords[settings.language];
  return (
    <td>
      <InterpretButton
        target={ai.targetOf(row)}
        teaching={settings.teaching}
        language={settings.language}
        label={words.open}
        ariaLabel={words.name(row.validFrom, row.version)}
        blocked={ai.blockedOf(row, words)}
        onPanel={ai.onPanel(row)}
        onToggle={ai.onToggle(row)}
      />
    </td>
  );
}

/**
 * The privacy line above the versions, then whatever the open panel's answer or failure needs:
 * the answer predates the row's correction, the list was stale (409) and wants a refresh, or the
 * refresh took the row off the loaded pages.
 */
export function RateInterpretNotices({ ai, settings }: Props) {
  const words = rateInterpretWords[settings.language];
  return (
    <>
      <small className="fx-interpret-privacy">{words.privacy}</small>
      {ai.changed && (
        <MessageBar tone="warning" role="status">
          {words.changed}
        </MessageBar>
      )}
      {ai.stale && (
        <MessageBar tone="warning" role="status">
          <p>{words.stale}</p>
          <button type="button" className="btn btn-secondary" onClick={ai.refresh}>
            {words.refresh}
          </button>
        </MessageBar>
      )}
      {ai.missing && (
        <MessageBar tone="info" role="status">
          {words.missing(ai.missing.validFrom, ai.missing.version)}
        </MessageBar>
      )}
    </>
  );
}
