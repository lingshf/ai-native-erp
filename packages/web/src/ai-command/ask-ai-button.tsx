import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { label, type Language } from "../ui/index.ts";

const CommandBar = lazy(() => import("./command-bar.tsx"));

/**
 * AI-02 (D851): the resident appbar entry. Ctrl+K (⌘K on macOS) or a click opens the lazy command
 * bar; on close, focus returns to whatever held it when the bar opened.
 */
export function AskAiButton({ language }: { language: Language }) {
  const [open, setOpen] = useState(false);
  const opener = useRef<Element | null>(null);
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      const chord = (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey;
      if (!chord || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      opener.current ??= document.activeElement;
      setOpen(true);
    };
    addEventListener("keydown", keydown);
    return () => removeEventListener("keydown", keydown);
  }, []);
  useEffect(() => {
    if (open) return;
    if (opener.current instanceof HTMLElement) opener.current.focus();
    opener.current = null;
  }, [open]);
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
          setOpen(true);
        }}
      >
        ✦ <span>{label(language, "ai.ask")}</span>
      </button>
      {open && (
        <Suspense fallback={null}>
          <CommandBar language={language} close={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
