import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { FxRevaluationText } from "../ui/fx-revaluation-labels.ts";
import { refetchFirstPage } from "../fx/fx-api.ts";
import { Field, useWrite } from "../fx/fx-parts.tsx";
import { AccountSelect, fits, useAccounts } from "./account-select.tsx";
import { fetchCashPage, keys, postCash } from "./revaluation-api.ts";
import { Problem, fieldText } from "./revaluation-problem.tsx";

const fields = ["account", "currency"] as const;

/** The registered foreign cash accounts, 100 a page with [Load more] (D821 14). */
function CashList({ t, company }: { t: FxRevaluationText; company: string }) {
  const pages = useInfiniteQuery({
    queryKey: keys.cash(company),
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) => fetchCashPage(company, pageParam, signal),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const rows = pages.data?.pages.flatMap((page) => page.items) ?? [];
  if (pages.isPending) return <p role="status">{t("master.loading")}</p>;
  if (pages.isError)
    return <Problem t={t} error={pages.error} company={company} onRetry={pages.refetch} />;
  if (!rows.length) return <p>{t("fx.cash.none")}</p>;
  return (
    <>
      <div className="grid-wrap">
        <table className="grid" aria-label={t("fx.cash")}>
          <thead>
            <tr>
              <th scope="col">{t("fx.cashAccount")}</th>
              <th scope="col">{t("fx.currency")}</th>
              <th scope="col">{t("fx.recordedAt")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.account}>
                <td>{row.account}</td>
                <td>{row.currency}</td>
                <td>{row.recordedAt}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages.hasNextPage && (
        <button
          type="button"
          className="btn btn-secondary"
          disabled={pages.isFetchingNextPage}
          onClick={() => void pages.fetchNextPage()}
        >
          {t("fx.loadMore")}
        </button>
      )}
    </>
  );
}

/** Registers an account's foreign currency (POST /account-currencies); refusals sit by the field. */
export function CashSection({ t, company }: { t: FxRevaluationText; company: string }) {
  const client = useQueryClient();
  const accounts = useAccounts(company);
  const [account, setAccount] = useState("");
  const [currency, setCurrency] = useState("");
  const register = useWrite(
    () => postCash(company, { account, currency }),
    () => {
      setAccount("");
      setCurrency("");
      void refetchFirstPage(client, keys.cash(company));
    },
  );
  return (
    <section aria-labelledby="fxr-cash">
      <h2 id="fxr-cash">{t("fx.cash")}</h2>
      <CashList t={t} company={company} />
      <form
        className="ui-form-grid"
        aria-labelledby="fxr-cash"
        onSubmit={(event) => {
          event.preventDefault();
          register.run();
        }}
      >
        <AccountSelect
          t={t}
          id="fxr-cash-account"
          label={t("fx.cashAccount")}
          value={account}
          error={fieldText(t, register.error, "account")}
          options={(accounts.data ?? []).filter(fits.cash)}
          disabled={register.pending}
          onChange={setAccount}
        />
        <Field
          id="fxr-cash-currency"
          label={t("fx.code")}
          error={fieldText(t, register.error, "currency")}
        >
          {(aria) => (
            <input
              {...aria}
              required
              maxLength={3}
              autoComplete="off"
              value={currency}
              onChange={(event) => setCurrency(event.target.value.toUpperCase())}
            />
          )}
        </Field>
        <div className="ui-form-actions">
          <button type="submit" className="btn btn-primary" disabled={register.pending}>
            {t("fx.cash.register")}
          </button>
        </div>
      </form>
      <Problem
        t={t}
        error={register.error}
        company={company}
        fields={fields}
        onRetry={register.run}
      />
    </section>
  );
}
