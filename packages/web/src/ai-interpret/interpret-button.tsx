import { lazy, Suspense, useRef, useState } from "react";
import type { Language } from "../ui/index.ts";
import type { InterpretTarget } from "./use-interpret.ts";

const InterpretPanel = lazy(() => import("./interpret-panel.tsx"));
const words = { zh: "AI 解读", en: "AI interpret" } as const;

/**
 * AI-04 (D836, D852): the "✦ AI interpretation" entry a page puts in its toolbar. The panel and its
 * wording load on first click; the page keys this button by its target so a new target starts fresh.
 */
export function InterpretButton({
  target,
  teaching,
  language,
}: {
  target: InterpretTarget;
  teaching: boolean;
  language: Language;
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={button}
        type="button"
        className="btn btn-secondary ai-interpret-open"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        ✦ {words[language]}
      </button>
      {open && (
        <Suspense fallback={null}>
          <InterpretPanel
            target={target}
            teaching={teaching}
            language={language}
            close={() => {
              setOpen(false);
              button.current?.focus();
            }}
          />
        </Suspense>
      )}
    </>
  );
}
