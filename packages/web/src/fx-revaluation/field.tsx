import type { ReactNode } from "react";

type Aria = { id: string; "aria-invalid": boolean; "aria-describedby"?: string };

/**
 * A labelled field whose error, when present, sits beside it and names it. The same shape as
 * `fx/fx-parts.tsx` `Field`, kept here so the rate page's chunks stay unchanged (D826).
 */
export function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error: string | null;
  children: (aria: Aria) => ReactNode;
}) {
  const errorId = `${id}-error`;
  return (
    <div className="ui-field">
      <label htmlFor={id}>{label}</label>
      {children({
        id,
        "aria-invalid": error !== null,
        ...(error && { "aria-describedby": errorId }),
      })}
      {error && (
        <p id={errorId} className="ui-error-text">
          {error}
        </p>
      )}
    </div>
  );
}
