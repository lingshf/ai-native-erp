import type { ReactNode } from "react";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import { MessageBar } from "../ui/components/index.tsx";
import type { Language } from "../ui/index.ts";
import type { TaxText } from "../ui/tax-labels.ts";
import { ruleOf } from "./tax-api.ts";

/** What every section of the page needs: the company, its text, its money format and preferences. */
export type TaxPage = {
  company: CompanyDto;
  t: TaxText;
  money: (minor: number) => string;
  language: Language;
  teaching: boolean;
};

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
