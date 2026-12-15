import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { label, type Language } from "../ui/index.ts";

const CommandBar = lazy(() => import("./command-bar.tsx"));

declare global {
  interface WindowEventMap {
    /** Opens the command bar with `detail` typed as its prompt (NAV-01c, D1199 §5). */
    "ask-ai": CustomEvent<string>;
  }
}

/**
 * AI-02 (D851): the resident appbar entry. Ctrl+K (⌘K on macOS), a click or an `ask-ai` window
 * event opens the lazy command bar; on close, focus returns to whatever held it when the bar opened,
 * or moves to the main area when a page opened from the bar (NAV-01e).
 */
export function AskAiButton({ language }: { language: Language }) {
  // The prompt the bar opens with (the bar reads it once, on mount); undefined while it is closed.
  const [prompt, setPrompt] = useState<string>();
  const opener = useRef<Element | null>(null);
  useEffect(() => {
    const open = (typed = "") => {
      opener.current ??= document.activeElement;
      setPrompt(typed);
    };
    const keydown = (event: KeyboardEvent) => {
      const chord = (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey;
      if (!chord || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      open();
    };
    const ask = (event: CustomEvent<string>) => open(event.detail);
    addEventListener("keydown", keydown);
    addEventListener("ask-ai", ask);
    return () => {
      removeEventListener("keydown", keydown);
      removeEventListener("ask-ai", ask);
    };
  }, []);
  useEffect(() => {
    if (prompt !== undefined) return;
    if (opener.current instanceof HTMLElement) opener.current.focus();
    opener.current = null;
  }, [prompt]);
  return (
    <>
      <button
        type="button"
        className="appbar-ai"
        title={label(language, "ai.askTitle")}
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K"
        onClick={(event) => {
          opener.current ??= event.currentTarget;
          setPrompt("");
        }}
      >
        ✦ <span>{label(language, "ai.ask")}</span>
      </button>
      {prompt !== undefined && (
        <Suspense fallback={null}>
          <CommandBar
            language={language}
            prompt={prompt}
            close={(toPage) => {
              if (toPage) opener.current = document.getElementById("workspace-main");
              setPrompt(undefined);
            }}
          />
        </Suspense>
      )}
    </>
  );
}
