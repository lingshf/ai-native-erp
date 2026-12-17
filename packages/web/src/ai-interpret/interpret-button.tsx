import { lazy, Suspense, useLayoutEffect, useRef, useState } from "react";
import type { Language } from "../ui/index.ts";
import type { InterpretTarget, OnPanel } from "./use-interpret.ts";

const InterpretPanel = lazy(() => import("./interpret-panel.tsx"));
const words = { zh: "AI 解读", en: "AI interpret" } as const;

/** Whether focus is inside the panel rendered right after `opener` (its own, once loaded). */
function focusInPanelAfter(opener: HTMLElement | null) {
  const panel = document.activeElement?.closest(".ai-interpret");
  return Boolean(panel) && panel === opener?.nextElementSibling;
}

/**
 * AI-04 (D836, D852): the "✦ AI interpretation" entry a page puts in its toolbar. The panel and its
 * wording load on first click; the page keys this button by its target so a new target starts fresh.
 * `label` replaces the default words, e.g. FAMA-02b's "让 AI 讲解这个例子"; the ✦ mark stays.
 * `onPanel` (D1106) reports the panel's open, pending, answered and error state to the page.
 * `ariaLabel` names a row's ✦; a non-empty `blocked` (D1110) is the reason it cannot open now: the
 * button stays focusable with `aria-disabled` and that title, and clicks do nothing.
 * `onToggle` (D1115) hears each click's new open state at once, before the panel has loaded.
 * A changed `abortKey` (D1124) cancels the open panel's pending request as its Cancel button does.
 * A `blocked` that arrives while the panel is open and not waiting (D1273 ②) closes it, leaving
 * focus where it is unless it was inside the panel (e.g. on Cancel), when it returns to ✦ (S73 F1);
 * while it waits, the page's "waiting" reason leaves it open.
 */
export function InterpretButton({
  target,
  teaching,
  language,
  label,
  onPanel,
  ariaLabel,
  blocked,
  onToggle,
  abortKey,
}: {
  target: InterpretTarget;
  teaching: boolean;
  language: Language;
  label?: string;
  onPanel?: OnPanel;
  ariaLabel?: string;
  blocked?: string;
  onToggle?: (open: boolean) => void;
  abortKey?: number;
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panelPending = useRef(false);
  const reportPanel: OnPanel = (state) => {
    panelPending.current = state.pending;
    onPanel?.(state);
  };
  // `blocked` was computed from the report the page had when this render began; judge it against
  // that same report, as the panel's own layout effect may report a newer one first.
  const closesOnBlocked = open && Boolean(blocked) && !panelPending.current;
  useLayoutEffect(() => {
    if (!closesOnBlocked) return;
    if (focusInPanelAfter(button.current)) button.current?.focus();
    setOpen(false);
    onToggle?.(false);
  });
  return (
    <>
      <button
        ref={button}
        type="button"
        className="btn btn-secondary ai-interpret-open"
        aria-expanded={open}
        aria-label={ariaLabel}
        aria-disabled={blocked ? true : undefined}
        title={blocked || undefined}
        onClick={() => {
          if (blocked) return;
          setOpen(!open);
          onToggle?.(!open);
        }}
      >
        ✦ {label ?? words[language]}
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
            onPanel={reportPanel}
            abortKey={abortKey}
          />
        </Suspense>
      )}
    </>
  );
}
