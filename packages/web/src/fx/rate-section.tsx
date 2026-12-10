import type { FxRateDto } from "@erp/core/contracts/fx";
import type { FxText } from "../ui/fx-labels.ts";
import type { RateFilter } from "./fx-address.ts";
import { ratePagesKey } from "./fx-api.ts";
import { Failure } from "./fx-parts.tsx";
import type { InterpretSettings } from "./rate-interpret.tsx";
import { RateEntry } from "./rate-entry.tsx";
import { RateFilterBar } from "./rate-filter.tsx";
import { RateVersions } from "./rate-versions.tsx";
import type { Check, useCurrencies } from "./use-currencies.ts";
import { useRates } from "./use-rates.ts";

const focusAddCurrency = () => document.getElementById("fx-code")?.focus();

type SelectedProps = {
  t: FxText;
  company: string;
  filter: RateFilter & { currency: string };
  onSaved: (row: FxRateDto) => void;
  settings: InterpretSettings;
};

/** Entry and versions of the chosen currency; nothing is requested before one is chosen. */
function SelectedRates({ t, company, filter, onSaved, settings }: SelectedProps) {
  const rates = useRates(company, filter);
  const type = t(`fx.rateType.${filter.type}`);
  return (
    <>
      <RateEntry
        t={t}
        company={company}
        type={filter.type}
        currency={filter.currency}
        onSaved={(row) => {
          onSaved(row);
          void rates.reload();
        }}
        onAddCurrency={focusAddCurrency}
      />
      <RateVersions
        t={t}
        rates={rates}
        empty={t("fx.noRates", { currency: filter.currency, type })}
        company={company}
        list={ratePagesKey(company, filter).join("|")}
        settings={settings}
      />
    </>
  );
}

type SectionProps = Omit<SelectedProps, "filter"> & {
  filter: RateFilter;
  check: Check;
  retryCheck: () => void;
  selected: string | null;
  options: readonly string[];
  currencies: ReturnType<typeof useCurrencies>;
  onFilter: (next: RateFilter) => void;
};

/** The rate area as the register and the address allow (task book "入口参数与异常"). */
export function RateSection({ t, check, retryCheck, selected, ...props }: SectionProps) {
  const { currencies, filter } = props;
  if (check === "pending" || !currencies.first) return null;
  if (check === "failed") return <Failure t={t} onRetry={retryCheck} />;
  if (selected === null && !currencies.pages.hasNextPage && props.options.length === 0)
    return (
      <div role="status">
        <p>{t("fx.addFirst")}</p>
        <button type="button" className="btn btn-secondary" onClick={focusAddCurrency}>
          {t("fx.addCurrency")}
        </button>
      </div>
    );
  return (
    <>
      <RateFilterBar
        t={t}
        filter={filter}
        selected={selected}
        options={props.options}
        currencies={currencies}
        onChange={props.onFilter}
      />
      {selected === null ? (
        <p role="status">{t("fx.choose")}</p>
      ) : (
        <SelectedRates
          t={t}
          company={props.company}
          filter={{ ...filter, currency: selected }}
          onSaved={props.onSaved}
          settings={props.settings}
        />
      )}
    </>
  );
}
