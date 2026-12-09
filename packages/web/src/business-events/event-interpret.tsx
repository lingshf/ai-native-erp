import { useState } from "react";
import type { BusinessResultDto } from "@erp/core/contracts/business-events";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { MessageBar } from "../ui/components/index.tsx";
import type { Language } from "../ui/index.ts";

export const eventInterpretWords = {
  zh: { open: "解读这笔事件", changed: "结果已更新，请重新解读" },
  en: { open: "Explain this event", changed: "The result has changed; interpret again" },
} as const;
/** A bare fieldset: it only carries `disabled` to the button inside. */
const bare = { border: 0, margin: 0, padding: 0, minInlineSize: 0 } as const;

/**
 * AI-26 (D1092 §5): the detail's ✦ for the event on screen. The page keys this by event id, so
 * another event starts a fresh panel; a refresh that changes this event's status keeps the panel
 * and marks its answer as outdated. Disabled with the page's other actions while editing or busy.
 */
export function EventInterpret({
  company,
  detail,
  teaching,
  language,
  disabled,
}: {
  company: string;
  detail: BusinessResultDto;
  teaching: boolean;
  language: Language;
  disabled: boolean;
}) {
  const [openedStatus] = useState(detail.status);
  const words = eventInterpretWords[language];
  const { id, date } = detail.event;
  return (
    <fieldset className="event-interpret" style={bare} disabled={disabled}>
      <InterpretButton
        target={{ company, month: date.slice(0, 7), scope: { kind: "businessEvent", eventId: id } }}
        teaching={teaching}
        language={language}
        label={words.open}
      />
      {detail.status !== openedStatus && (
        <MessageBar tone="warning" role="status">
          {words.changed}
        </MessageBar>
      )}
    </fieldset>
  );
}
