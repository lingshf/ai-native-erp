import { useEffect, useRef } from "react";

/**
 * The result of a confirmed write. The write removes the button that had the focus, so the
 * message takes it (FX-AC-19) and screen readers announce it.
 */
export function Outcome({ text }: { text: string }) {
  const own = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (text) own.current?.focus();
  }, [text]);
  return (
    <p ref={own} role="status" tabIndex={-1}>
      {text}
    </p>
  );
}
