import { type ReactNode, useEffect, useRef, useState } from "react";
import { MessageBar } from "../ui/components/index.tsx";
import type { FxText } from "../ui/fx-labels.ts";
import { type Problem, problemOf } from "./fx-api.ts";

/** A labelled field whose error, when present, sits beside it and names it (AC 3). */
export function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error: string | null;
  children: (aria: {
    id: string;
    "aria-invalid": boolean;
    "aria-describedby"?: string;
  }) => ReactNode;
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

/** A failed request: one sentence and [Retry] (product guidelines). */
export function Failure({ t, onRetry }: { t: FxText; onRetry: () => void }) {
  return (
    <MessageBar tone="danger" role="alert">
      <p>{t("master.error")}</p>
      <button type="button" className="btn btn-secondary" onClick={onRetry}>
        {t("master.retry")}
      </button>
    </MessageBar>
  );
}

/** One write at a time: its pending flag and last error; `run` again is [Retry] with the same input. */
export function useWrite<T>(send: () => Promise<T>, done: (value: T) => void) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const run = () => {
    setPending(true);
    setError(null);
    send()
      .then(done, (failure: unknown) => setError(failure))
      .finally(() => setPending(false));
  };
  return { run, pending, error };
}

/** False once the component is gone, so a late answer can still update caches but not the page. */
export function useLive() {
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);
  return live;
}

/** The failed write as the page reads it; a field error also takes the focus to `fx-<path>`. */
export function useProblem(error: unknown): Problem | null {
  const problem = error ? problemOf(error) : null;
  const path = problem?.kind === "field" ? problem.path : null;
  useEffect(() => {
    if (error && path) document.getElementById(`fx-${path}`)?.focus();
  }, [error, path]);
  return problem;
}

/** The text beside field `path` when the failed write names it. */
export const fieldError = (t: FxText, problem: Problem | null, path: string) =>
  problem?.kind === "field" && problem.path === path ? t("fx.error.format") : null;
