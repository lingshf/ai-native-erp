import type { ReactNode } from "react";
import type { Language } from "../ui/index.ts";
import { OrderListFailure, OrderListMore } from "../trade-orders/order-list-bars.tsx";

/** The parts of a react-query infinite query a paged section reads. */
export type PageState = {
  isPending: boolean;
  isError: boolean;
  isSuccess: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  refetch: () => unknown;
  fetchNextPage: () => unknown;
};

type PagedProps = {
  language: Language;
  loading: string;
  pages: PageState;
  rowCount: number;
  empty: string;
  children: ReactNode;
};

/** Loading, failure with retry, empty text, the table (`children`) and "Load more". */
export function Paged({ language, loading, pages, rowCount, empty, children }: PagedProps) {
  return (
    <>
      {pages.isPending && <p role="status">{loading}</p>}
      {pages.isError && (
        <OrderListFailure language={language} onRetry={() => void pages.refetch()} />
      )}
      {pages.isSuccess && rowCount === 0 && <p className="empty-state">{empty}</p>}
      {rowCount > 0 && children}
      {pages.hasNextPage && (
        <OrderListMore
          language={language}
          loading={pages.isFetchingNextPage}
          onMore={() => void pages.fetchNextPage()}
        />
      )}
    </>
  );
}
