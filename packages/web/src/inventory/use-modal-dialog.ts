import { type KeyboardEvent, useEffect, useRef } from "react";

const focusable =
  "button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),a[href],[tabindex='0']";

/**
 * A modal <dialog> as in TradeInvoiceDetail.tsx: showModal and focus on mount, Esc closes,
 * Tab cycles inside. Esc inside an AI-15 ✦ panel in the dialog leaves the dialog open, since the
 * panel closes itself. Returns the props to spread on the dialog.
 */
export function useModalDialog(close: () => void) {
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
      if (!(event.target as Element).closest(".ai-interpret")) close();
    }
    if (event.key === "Tab") cycleFocus(event);
  };
  const onCancel = (event: { preventDefault: () => void }) => {
    event.preventDefault();
    close();
  };
  return { ref, tabIndex: -1, onKeyDown, onCancel };
}

function cycleFocus(event: KeyboardEvent<HTMLDialogElement>) {
  const dialog = event.currentTarget;
  const nodes = Array.from(dialog.querySelectorAll<HTMLElement>(focusable));
  const [first, last] = [nodes[0], nodes.at(-1)];
  const active = document.activeElement;
  if (!first || !last) {
    event.preventDefault();
  } else if (event.shiftKey && (active === first || active === dialog)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || active === dialog)) {
    event.preventDefault();
    first.focus();
  }
}
