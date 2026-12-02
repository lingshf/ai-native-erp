import { useEffect, useRef, useState } from "react";
import type { Language } from "./ui/index.ts";
import { MessageBar } from "./ui/components/index.tsx";
import {
  type AiHandoffFor,
  type AiHandoffPage,
  takeAiHandoff,
  watchAiHandoff,
} from "./ai-handoff.ts";

const text = {
  zh: {
    filled: "✦ 这些内容由 AI 填写，请核对后保存",
    foreign: "AI 内容属于另一家公司，已丢弃。",
    locked: "AI 内容未填入：当前单据正在提交，完成后请重新填入。",
  },
  en: {
    filled: "✦ AI filled this in. Review it, then save.",
    foreign: "The AI content belongs to another company and was discarded.",
    locked: "The AI content was not filled in: a document is being submitted. Fill it again after.",
  },
} as const;
type Notice = "foreign" | "locked";

type AiFillOptions<P extends AiHandoffPage> = {
  /** True while the page cannot take new input (e.g. an invoice post in flight). */
  locked: () => boolean;
  /** Fills a new unsaved entry; returns its id, or null when the user kept their own input. */
  fill: (value: AiHandoffFor<P>) => string | null;
};

/**
 * AI-02 / AI-03 (D851, D853): takes the command bar hand-off for `page`. On mount it takes any
 * pending hand-off (another company's is discarded with a notice); while mounted it takes only this
 * company's, since a company switch remounts the page. Returns the id of the AI-filled entry.
 */
export function useAiHandoff<P extends AiHandoffPage>(
  page: P,
  company: string,
  options: AiFillOptions<P>,
) {
  const [filled, setFilled] = useState<string | null>(null),
    [notice, setNotice] = useState<Notice | null>(null);
  const latest = useRef({ company, options });
  latest.current = { company, options };
  useEffect(() => {
    const apply = (mounting: boolean) => {
      const { company: own, options: current } = latest.current;
      const value = takeAiHandoff(page, (item) => mounting || item.company === own);
      if (!value) return;
      if (value.company !== own || current.locked()) {
        setNotice(value.company !== own ? "foreign" : "locked");
        return;
      }
      setNotice(null);
      const id = current.fill(value);
      if (id !== null) setFilled(id);
    };
    apply(true);
    return watchAiHandoff(() => apply(false));
  }, [page]);
  return { filled, notice };
}

/** The notice of a discarded hand-off, then the "filled by AI" bar while the entry is unsaved. */
export function AiFillBars(props: {
  notice: Notice | null;
  aiFilled: boolean;
  language: Language;
}) {
  const words = text[props.language];
  return (
    <>
      {props.notice && (
        <MessageBar tone="warning" role="status">
          {words[props.notice]}
        </MessageBar>
      )}
      {props.aiFilled && (
        <MessageBar tone="info" role="status">
          {words.filled}
        </MessageBar>
      )}
    </>
  );
}
