import { useEffect, useEffectEvent, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import type { FxCurrencyDto } from "@erp/core/contracts/fx";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import { MessageBar } from "../ui/components/index.tsx";
import type { FxText } from "../ui/fx-labels.ts";
import { filterAddress, malformed, type RateFilter, readFilter } from "./fx-address.ts";
import { forgetCompany, rememberCurrency } from "./fx-api.ts";
import { useLive } from "./fx-parts.tsx";
import { CurrencySection } from "./currency-section.tsx";
import type { InterpretSettings } from "./rate-interpret.tsx";
import { RateSection } from "./rate-section.tsx";
import { type Check, defaultOf, useAddressCheck, useCurrencies } from "./use-currencies.ts";

/** A usable address currency, else (none in the address) the first page's default. */
function selectedOf(check: Check, asked: string | null, fallback: FxCurrencyDto | undefined) {
  if (check === "valid") return asked;
  return check === "none" ? (fallback?.code ?? null) : null;
}

/** Active foreign currencies of the loaded pages, plus the chosen one wherever it came from. */
function optionsOf(rows: readonly FxCurrencyDto[], accounting: string, selected: string | null) {
  const codes = rows.filter((row) => row.active && row.code !== accounting).map((row) => row.code);
  return selected && !codes.includes(selected) ? [...codes, selected] : codes;
}

/** One company's register and rates; keyed by company, so a switch starts afresh (§11). */
export function FxWorkspace({
  company,
  t,
  settings,
}: {
  company: CompanyDto;
  t: FxText;
  settings: InterpretSettings;
}) {
  const [params, setParams] = useSearchParams();
  const client = useQueryClient();
  const { code, currency: accounting } = company;
  // Once per mount, before the queries subscribe: a returning company starts from first pages.
  useState(() => forgetCompany(client, code));
  const live = useLive();
  const [notice, setNotice] = useState<string | null>(null);
  const filter = readFilter(params);
  const currencies = useCurrencies(code);
  const address = useAddressCheck(code, accounting, filter.currency);
  const fallback = defaultOf(currencies.first, accounting);
  const selected = selectedOf(address.check, filter.currency, fallback);
  // A write answered after a company switch must not take the address back to this company.
  const go = (next: RateFilter, replace = false) => {
    if (live.current) setParams(filterAddress(code, next), { replace });
  };
  const remember = (row: FxCurrencyDto) => rememberCurrency(client, code, row);

  const repair = useEffectEvent(() => {
    if (address.check !== "invalid") return go(filter, true);
    if (fallback) remember(fallback);
    const next = fallback?.code ?? null;
    setNotice(
      next ? t("fx.addressCurrency", { code: filter.currency ?? "", next }) : t("fx.choose"),
    );
    go({ ...filter, currency: next }, true);
  });
  // The address is rewritten once, after the by-code read has judged the currency.
  const settled = address.check !== "pending";
  const invalid = address.check === "invalid" && currencies.first !== undefined;
  const due = settled && (malformed(params) || invalid);
  useEffect(() => {
    if (due) repair();
  }, [due]);

  const choose = (next: RateFilter) => {
    const row = currencies.rows.find((item) => item.code === next.currency);
    if (row) remember(row);
    go(next);
  };
  const added = (row: FxCurrencyDto) => {
    remember(row);
    go({ ...filter, currency: row.code });
    void currencies.reload();
  };
  const deactivated = (row: FxCurrencyDto) => {
    currencies.patch(row);
    void currencies.reload();
    setNotice(t("fx.deactivated", { code: row.code }));
    // The current currency is gone: name it in the address so the default replaces it with a note.
    if (row.code === selected) go({ ...filter, currency: row.code }, true);
  };
  return (
    <>
      {notice && (
        <MessageBar tone="info" role="status">
          <p>{notice}</p>
        </MessageBar>
      )}
      <CurrencySection
        t={t}
        company={code}
        accounting={accounting}
        currencies={currencies}
        onAdded={added}
        onDeactivated={deactivated}
      />
      <section aria-labelledby="fx-rates-title">
        <h3 id="fx-rates-title">{t("fx.rates")}</h3>
        <RateSection
          t={t}
          company={code}
          filter={filter}
          check={address.check}
          retryCheck={address.retry}
          selected={selected}
          options={optionsOf(currencies.rows, accounting, selected)}
          currencies={currencies}
          onFilter={choose}
          onSaved={(row) => setNotice(t("fx.saved", { date: row.validFrom, n: row.version }))}
          settings={settings}
        />
      </section>
    </>
  );
}
