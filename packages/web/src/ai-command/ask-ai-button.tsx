import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { label, type Language } from "../ui/index.ts";

const CommandBar = lazy(() =>
  import("./command-bar.tsx").then((module) => ({ default: module.CommandBar })),
);

/**
 * AI-02 (D851): the resident appbar entry. Ctrl+K (⌘K on macOS) or a click opens the lazy command
 * bar; on close, focus returns to whatever held it when the bar opened.
 */
export function AskAiButton({ language }: { language: Language }) {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const openFrom = useCallback((element: Element | null) => {
    if (opener.current) return;
    opener.current = element instanceof HTMLElement ? element : null;
    setOpen(true);
  }, []);
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      if (event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      openFrom(document.activeElement);
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [openFrom]);
  useEffect(() => {
    if (open) return;
    opener.current?.focus();
    opener.current = null;
  }, [open]);
  return (
    <>
      <button
        type="button"
        className="appbar-ai"
        title={label(language, "ai.askTitle")}
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K Meta+K"
        onClick={(event) => openFrom(event.currentTarget)}
      >
        ✦ <span className="appbar-ai-text">{label(language, "ai.ask")}</span>
      </button>
      {open && (
        <Suspense fallback={null}>
          <CommandBar language={language} close={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
