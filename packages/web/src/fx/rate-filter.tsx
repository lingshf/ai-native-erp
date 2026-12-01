import type { FxText } from "../ui/fx-labels.ts";
import type { RateFilter, RateType } from "./fx-address.ts";
import { MoreCurrencies } from "./currency-section.tsx";
import type { useCurrencies } from "./use-currencies.ts";

const types: readonly RateType[] = ["spot", "closing"];

/** Type, source currency and earliest valid-from day; each change is a new history entry. */
export function RateFilterBar({
  t,
  filter,
  selected,
  options,
  currencies,
  onChange,
}: {
  t: FxText;
  filter: RateFilter;
  selected: string | null;
  options: readonly string[];
  currencies: ReturnType<typeof useCurrencies>;
  onChange: (next: RateFilter) => void;
}) {
  return (
    <div className="filter-bar">
      <div className="field">
        <label htmlFor="fx-type">{t("fx.rateType")}</label>
        <select
          id="fx-type"
          value={filter.type}
          onChange={(event) => onChange({ ...filter, type: event.target.value as RateType })}
        >
          {types.map((type) => (
            <option key={type} value={type}>
              {t(`fx.rateType.${type}`)}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="fx-currency">{t("fx.source")}</label>
        <select
          id="fx-currency"
          value={selected ?? ""}
          onChange={(event) => onChange({ ...filter, currency: event.target.value })}
        >
          {selected === null && (
            <option value="" disabled>
              {t("fx.choose")}
            </option>
          )}
          {options.map((code) => (
            <option key={code}>{code}</option>
          ))}
        </select>
      </div>
      <MoreCurrencies t={t} currencies={currencies} />
      <div className="field">
        <label htmlFor="fx-from">{t("fx.from")}</label>
        <input
          id="fx-from"
          type="date"
          value={filter.from}
          onChange={(event) => onChange({ ...filter, from: event.target.value })}
        />
      </div>
    </div>
  );
}
