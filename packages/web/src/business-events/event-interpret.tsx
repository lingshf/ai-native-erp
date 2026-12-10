import { useLayoutEffect, useRef, useState } from "react";
import type { BusinessResultDto } from "@erp/core/contracts/business-events";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
import { MessageBar } from "../ui/components/index.tsx";
import type { Language } from "../ui/index.ts";

export const eventInterpretWords = {
  zh: {
    open: "解读这笔事件",
    changed: "结果已更新，请重新解读",
    privacy: "打开面板不发送；提交时发送给 AI",
  },
  en: {
    open: "Explain this event",
    changed: "The result has changed; interpret again",
    privacy: "Opening the panel sends nothing; Send shares with AI",
  },
} as const;
/** A bare fieldset: it only carries `disabled` to the button inside. */
const bare = { border: 0, margin: 0, padding: 0, minInlineSize: 0 } as const;
const closed: PanelState = { open: false, pending: false, answered: null, error: null };

/**
 * D1122 ②: whether a panel report is one of the moments that used to restart the answer's status
 * by a click or Esc inside the fieldset: Send (pending begins), Cancel (pending ends with neither
 * answer nor error), and Collapse or Esc in the panel (it closes). ✦ itself restarts by `onToggle`.
 */
function restarts(last: PanelState, next: PanelState) {
  if (!next.open) return true;
  if (!last.pending) return next.pending;
  return !next.pending && next.answered === null && next.error === null;
}

/**
 * AI-26 (D1092 §5): the detail's ✦ for the event on screen. The page keys this by event id, so
 * another event starts a fresh panel; a refresh that changes this event's status keeps the panel
 * and marks its answer as outdated until the panel sends again, opens or closes (each of which
 * clears the old answer). The privacy line is the panel disclosure's opening clause, word for word.
 * Disabled with the page's other actions while editing or busy.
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
  const [answeredStatus, setAnsweredStatus] = useState(detail.status);
  // The status the user last saw. Updated after the button's and panel's own layout effects, so a
  // panel report in a commit that also refreshes the status still reads the one clicked on.
  const shownStatus = useRef(detail.status);
  useLayoutEffect(() => {
    shownStatus.current = detail.status;
  }, [detail.status]);
  const lastReport = useRef(closed);
  const restart = () => setAnsweredStatus(shownStatus.current);
  const words = eventInterpretWords[language];
  const { id, date } = detail.event;
  return (
    <fieldset
      className="event-interpret"
      style={bare}
      disabled={disabled}
      onKeyDown={(event) => {
        if (event.key === "Escape") restart();
      }}
    >
      <InterpretButton
        target={{ company, month: date.slice(0, 7), scope: { kind: "businessEvent", eventId: id } }}
        teaching={teaching}
        language={language}
        label={words.open}
        onToggle={restart}
        onPanel={(report) => {
          if (restarts(lastReport.current, report)) restart();
          lastReport.current = report;
        }}
      />
      <small className="event-interpret-privacy">{words.privacy}</small>
      {detail.status !== answeredStatus && (
        <MessageBar tone="warning" role="status">
          {words.changed}
        </MessageBar>
      )}
    </fieldset>
  );
}
