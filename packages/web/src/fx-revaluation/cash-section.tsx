import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { refetchFirstPage } from "../fx/fx-api.ts";
import type { FxRevaluationText } from "../ui/fx-revaluation-labels.ts";
import { Field } from "./field.tsx";
import { useAction } from "./use-action.ts";
import { AccountSelect, fits, useAccounts } from "./account-select.tsx";
import { fetchCashPage, keys, postCash } from "./revaluation-api.ts";
import { Problem, fieldText } from "./revaluation-problem.tsx";

const fields = ["account", "currency"] as const;

/**
 * The registered foreign cash accounts, 100 a page with [Load more] (D821 14). After a
 * registration the list reads on, page by page, until the saved account is shown (c3); a failed
 * page stops that reading and offers [Retry] for that page.
 */
function CashList({
  t,
  company,
  reveal,
}: {
  t: FxRevaluationText;
  company: string;
  reveal: string | null;
}) {
  const pages = useInfiniteQuery({
    queryKey: keys.cash(company),
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) => fetchCashPage(company, pageParam, signal),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const rows = pages.data?.pages.flatMap((page) => page.items) ?? [];
  const hidden = reveal !== null && !rows.some((row) => row.account === reveal);
  const { isFetching, isError, hasNextPage, fetchNextPage } = pages;
  useEffect(() => {
    if (hidden && hasNextPage && !isFetching && !isError) void fetchNextPage();
  }, [hidden, hasNextPage, isFetching, isError, fetchNextPage]);
  if (pages.isPending) return <p role="status">{t("master.loading")}</p>;
  if (pages.isError && !rows.length)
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
              <tr key={row.account} aria-current={row.account === reveal || undefined}>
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
      {pages.isRefetchError || pages.isFetchNextPageError ? (
        <Problem
          t={t}
          error={pages.error}
          company={company}
          onRetry={pages.isFetchNextPageError ? fetchNextPage : pages.refetch}
        />
      ) : null}
    </>
  );
}

/** Registers an account's foreign currency (POST /account-currencies); refusals sit by the field. */
export function CashSection({ t, company }: { t: FxRevaluationText; company: string }) {
  const client = useQueryClient();
  const accounts = useAccounts(company);
  const [account, setAccount] = useState("");
  const [currency, setCurrency] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const { busy, failure, act } = useAction();
  const blocked = busy || !accounts.isSuccess;
  const register = () =>
    act(
      () => postCash(company, { account, currency }),
      (row) => {
        setSaved(row.account);
        setAccount("");
        setCurrency("");
        void refetchFirstPage(client, keys.cash(company));
      },
    );
  return (
    <section aria-labelledby="fxr-cash">
      <h2 id="fxr-cash">{t("fx.cash")}</h2>
      <CashList t={t} company={company} reveal={saved} />
      {accounts.isError && (
        <Problem t={t} error={accounts.error} company={company} onRetry={accounts.refetch} />
      )}
      <form
        className="ui-form-grid"
        aria-labelledby="fxr-cash"
        onSubmit={(event) => {
          event.preventDefault();
          register();
        }}
      >
        <AccountSelect
          t={t}
          id="fxr-cash-account"
          label={t("fx.cashAccount")}
          value={account}
          error={fieldText(t, failure, "account")}
          options={(accounts.data ?? []).filter(fits.cash)}
          disabled={blocked}
          onChange={setAccount}
        />
        <Field
          id="fxr-cash-currency"
          label={t("fx.code")}
          error={fieldText(t, failure, "currency")}
        >
          {(aria) => (
            <input
              {...aria}
              required
              maxLength={3}
              autoComplete="off"
              disabled={blocked}
              value={currency}
              onChange={(event) => setCurrency(event.target.value.toUpperCase())}
            />
          )}
        </Field>
        <div className="ui-form-actions">
          <button type="submit" className="btn btn-primary" disabled={blocked}>
            {t("fx.cash.register")}
          </button>
        </div>
      </form>
      <Problem t={t} error={failure} company={company} fields={fields} onRetry={register} />
    </section>
  );
}
