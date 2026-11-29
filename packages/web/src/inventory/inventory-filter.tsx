import { type FormEvent, useState } from "react";
import type { InventoryText } from "../ui/inventory-labels.ts";
import type { InventoryFilter } from "./inventory-link.ts";

const PREFIX_MAX_LENGTH = 60;

type FilterProps = {
  t: InventoryText;
  applied: InventoryFilter;
  onApply: (filter: InventoryFilter) => void;
  onClear: () => void;
  onRefresh: () => void;
};

function FilterActions({
  t,
  onClear,
  onRefresh,
}: Pick<FilterProps, "t" | "onClear" | "onRefresh">) {
  return (
    <div className="actions">
      <button type="submit" className="btn btn-secondary">
        {t("inv.filter.apply")}
      </button>
      <button type="button" className="btn btn-secondary" onClick={onClear}>
        {t("inv.filter.clear")}
      </button>
      <button type="button" className="btn btn-secondary" onClick={onRefresh}>
        {t("inv.listRefresh")}
      </button>
    </div>
  );
}

/** Product-code prefix and as-of date; Enter or "Apply" writes them to the address. */
export function InventoryFilterBar({ t, applied, onApply, onClear, onRefresh }: FilterProps) {
  const [draft, setDraft] = useState(applied);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onApply({ prefix: draft.prefix.trim().toUpperCase(), asOf: draft.asOf });
  };
  return (
    // biome-ignore lint/a11y/useSemanticElements: a submit form (Enter applies) that is a search landmark, as on the invoice page.
    <form
      className="filter-bar"
      role="search"
      aria-label={t("inv.filter")}
      noValidate
      onSubmit={submit}
    >
      <div className="field">
        <label htmlFor="inv-filter-prefix">{t("inv.filter.prefix")}</label>
        <input
          id="inv-filter-prefix"
          maxLength={PREFIX_MAX_LENGTH}
          autoComplete="off"
          value={draft.prefix}
          onChange={(event) => setDraft({ ...draft, prefix: event.target.value })}
        />
      </div>
      <div className="field">
        <label htmlFor="inv-filter-as-of">{t("inv.filter.asOf")}</label>
        <input
          id="inv-filter-as-of"
          type="date"
          value={draft.asOf}
          onChange={(event) => setDraft({ ...draft, asOf: event.target.value })}
        />
      </div>
      <FilterActions t={t} onClear={onClear} onRefresh={onRefresh} />
    </form>
  );
}
