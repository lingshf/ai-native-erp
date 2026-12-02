import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { accountsPageSchema } from "@erp/core/contracts/master-data";
import { type VarianceRequestDto, varianceResultSchema } from "@erp/core/contracts/variance";
import { masterRequest } from "../master-data-client.ts";
import { listMore, pageItems, usePages } from "./use-pages.ts";
import type { AccountOptions } from "./variance-account-field.tsx";

/** FAMA-07 (D863): the variances, and with accounts the checked entry; nothing is stored. */
export function useVarianceCalculation() {
  return useMutation({
    mutationFn: (request: VarianceRequestDto) =>
      masterRequest("/api/v1/ma/variance", varianceResultSchema, { method: "POST", body: request }),
  });
}

/**
 * The company's accounts in pages of 100, read only after an account field is first focused and
 * then page by page as the fields ask (PG-05). Only active accounts that allow manual entries can
 * take a line of the entry.
 */
export function useVarianceAccounts(company: string) {
  const [opened, setOpened] = useState(false);
  const query = usePages("/api/v1/accounts", company, accountsPageSchema, "", opened);
  const accounts = pageItems(query).filter((account) => account.active && account.manualAllowed);
  const { more, failed } = listMore(query);
  const options: AccountOptions = {
    accounts,
    open: () => setOpened(true),
    more,
    searching: query.isFetching,
  };
  return { options, failed };
}
