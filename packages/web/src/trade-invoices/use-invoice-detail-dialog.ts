import { type KeyboardEvent, useEffect, useRef } from "react";

const focusable =
  "button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),[tabindex='0']";

/**
 * The invoice detail's modal <dialog> in the same shape as Journals.tsx `Modal` (showModal,
 * focus on open, Esc / cancel closes, Tab cycles inside). Returns the props to spread on the dialog.
 */
export function useInvoiceDetailDialog(close: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    dialog.focus();
    return () => dialog.close();
  }, []);
  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      // AI-21: Esc inside the ✦ panel (interpret-panel.tsx) closes only the panel.
      if (!(event.target as Element).closest(".ai-interpret")) close();
    }
    if (event.key !== "Tab") return;
    const nodes = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(focusable));
    const first = nodes[0];
    const last = nodes.at(-1);
    if (!first) {
      event.preventDefault();
      return;
    }
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === ref.current)) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && (active === last || active === ref.current)) {
      event.preventDefault();
      first.focus();
    }
  };
  const onCancel = (event: { preventDefault: () => void }) => {
    event.preventDefault();
    close();
  };
  return { ref, tabIndex: -1, onKeyDown, onCancel };
}
