import { useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import type { CompanyDto } from "@erp/core/contracts";
import { MessageBar } from "../ui/components/index.tsx";
import type { TaxText } from "../ui/tax-labels.ts";
import { ruleOf, taxKey } from "./tax-api.ts";

/** What every section of the page needs: the company, its text and its money format. */
export type TaxPage = { company: CompanyDto; t: TaxText; money: (minor: number) => string };

/** A labelled field (Tab order follows the wireframe, top to bottom). */
export function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="ui-field">
      <label htmlFor={id}>{label}</label>
      {children}
    </div>
  );
}

/** A rule rejection reads as its own sentence and next step; anything else offers [Retry]. */
export function Problem({
  page,
  error,
  onRetry,
}: {
  page: TaxPage;
  error: unknown;
  onRetry?: () => void;
}) {
  const rule = ruleOf(error);
  const params = rule && Object.fromEntries(Object.entries(rule.params).map(shown(page)));
  return (
    <MessageBar tone="danger" role="alert">
      <p>{rule ? page.t(rule.key, params ?? {}) : page.t("master.error")}</p>
      {!rule && onRetry && (
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          {page.t("master.retry")}
        </button>
      )}
    </MessageBar>
  );
}
/** Server values named `…Minor` are amounts; the rest are shown as sent. */
const shown =
  ({ money }: TaxPage) =>
  ([name, value]: [string, string | number | boolean]) =>
    [name, name.endsWith("Minor") ? money(Number(value)) : String(value)] as const;

/**
 * One request at a time with its pending flag and last error. Writes name their company: once
 * done, every read of that company is fetched again.
 */
export function useAction<T>(send: () => Promise<T>, done: (value: T) => void, writes?: string) {
  const client = useQueryClient();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const run = () => {
    setPending(true);
    setError(null);
    send()
      .then((value) => {
        done(value);
        if (writes) return client.invalidateQueries({ queryKey: taxKey(writes) });
      }, setError)
      .finally(() => setPending(false));
  };
  return { run, pending, error, clear: () => setError(null) };
}
