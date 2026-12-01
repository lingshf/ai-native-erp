import { useEffect, useRef, useState } from "react";
import type { FxCurrencyDto } from "@erp/core/contracts/fx";
import type { FxText } from "../ui/fx-labels.ts";
import { AddCurrency } from "./add-currency.tsx";
import { DeactivateDialog } from "./deactivate-dialog.tsx";
import { Failure } from "./fx-parts.tsx";
import type { useCurrencies } from "./use-currencies.ts";

type Currencies = ReturnType<typeof useCurrencies>;
type SectionProps = {
  t: FxText;
  company: string;
  accounting: string;
  currencies: Currencies;
  onAdded: (row: FxCurrencyDto) => void;
  onDeactivated: (row: FxCurrencyDto) => void;
};

/** [Load more currencies]: the next register page, only when asked (AC 2a). */
export function MoreCurrencies({ t, currencies }: { t: FxText; currencies: Currencies }) {
  const { pages } = currencies;
  if (!pages.hasNextPage) return null;
  return (
    <button
      type="button"
      className="btn btn-secondary"
      disabled={pages.isFetchingNextPage}
      onClick={() => void pages.fetchNextPage()}
    >
      {t("fx.loadMoreCurrencies")}
    </button>
  );
}

function CurrencyRow({
  t,
  row,
  accounting,
  onAsk,
}: {
  t: FxText;
  row: FxCurrencyDto;
  accounting: boolean;
  onAsk: () => void;
}) {
  const status = accounting ? "fx.accounting" : row.active ? "fx.active" : "fx.inactive";
  return (
    <tr>
      <td>{row.code}</td>
      <td className="num">{row.scale}</td>
      <td>{t(status)}</td>
      <td>{row.recordedAt}</td>
      <td>
        {row.active && !accounting && (
          <button
            id={`fx-off-${row.code}`}
            type="button"
            className="btn btn-secondary"
            onClick={onAsk}
          >
            {t("fx.deactivate")}
          </button>
        )}
      </td>
    </tr>
  );
}

/** Esc or [Cancel] gives the focus back to the row's [Deactivate] (FX-AC-19). */
function useAsking() {
  const [asking, setAsking] = useState<string | null>(null);
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (asking !== null) last.current = asking;
    else if (last.current) document.getElementById(`fx-off-${last.current}`)?.focus();
  }, [asking]);
  return [asking, setAsking] as const;
}

/** The register: code, decimals, status and recorded at; add and deactivate (§11.2). */
export function CurrencySection({ t, company, accounting, currencies, ...on }: SectionProps) {
  const [asking, setAsking] = useAsking();
  const { pages, rows } = currencies;
  return (
    <section aria-labelledby="fx-currencies-title">
      <h3 id="fx-currencies-title">{t("fx.currency")}</h3>
      {pages.isPending && <p role="status">{t("master.loading")}</p>}
      {pages.isError && <Failure t={t} onRetry={() => void pages.refetch()} />}
      <div className="grid-wrap">
        <table className="grid" aria-labelledby="fx-currencies-title">
          <thead>
            <tr>
              <th scope="col">{t("fx.currency")}</th>
              <th scope="col" className="num">
                {t("fx.scale")}
              </th>
              <th scope="col">{t("fx.status")}</th>
              <th scope="col">{t("fx.recordedAt")}</th>
              <th scope="col">
                <span className="visually-hidden">{t("fx.deactivate")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <CurrencyRow
                key={row.code}
                t={t}
                row={row}
                accounting={row.code === accounting}
                onAsk={() => setAsking(row.code)}
              />
            ))}
          </tbody>
        </table>
      </div>
      <MoreCurrencies t={t} currencies={currencies} />
      <AddCurrency t={t} company={company} onAdded={on.onAdded} />
      {asking && (
        <DeactivateDialog
          t={t}
          company={company}
          code={asking}
          onClose={() => setAsking(null)}
          onDone={(row) => {
            setAsking(null);
            on.onDeactivated(row);
          }}
        />
      )}
    </section>
  );
}
