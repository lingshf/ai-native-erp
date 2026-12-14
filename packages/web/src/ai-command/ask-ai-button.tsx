import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { label, type Language } from "../ui/index.ts";

const CommandBar = lazy(() => import("./command-bar.tsx"));

/** Opens the command bar, optionally with a prompt typed and a place for focus to return to. */
export type AskAi = (options?: { prompt?: string; returnFocus?: HTMLElement }) => void;

/**
 * AI-02 (D851): the workspace's one lazy command bar, opened by Ctrl+K (⌘K on macOS), the appbar
 * button or, with the query typed, the menu search (NAV-01c, D1199 §5). On close, focus returns to
 * `returnFocus`, else to whatever held it when the bar opened. Returns the opener and the bar.
 */
export function useAskAi(language: Language) {
  const [bar, setBar] = useState<{ prompt?: string }>();
  const opener = useRef<Element | null>(null);
  const open: AskAi = ({ prompt, returnFocus } = {}) => {
    opener.current ??= returnFocus ?? document.activeElement;
    setBar({ prompt });
  };
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      const chord = (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey;
      if (!chord || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      opener.current ??= document.activeElement;
      setBar((current) => current ?? {});
    };
    addEventListener("keydown", keydown);
    return () => removeEventListener("keydown", keydown);
  }, []);
  useEffect(() => {
    if (bar) return;
    if (opener.current instanceof HTMLElement) opener.current.focus();
    opener.current = null;
  }, [bar]);
  const commandBar = bar && (
    <Suspense fallback={null}>
      <CommandBar language={language} prompt={bar.prompt} close={() => setBar(undefined)} />
    </Suspense>
  );
  return [open, commandBar] as const;
}

/** The resident appbar entry (AI-02, D851). */
export function AskAiButton({ language, askAi }: { language: Language; askAi: AskAi }) {
  return (
    <button
      type="button"
      className="appbar-ai"
      title={label(language, "ai.askTitle")}
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+K"
      onClick={(event) => askAi({ returnFocus: event.currentTarget })}
    >
      ✦ <span>{label(language, "ai.ask")}</span>
    </button>
  );
}
