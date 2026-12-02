import { useQuery } from "@tanstack/react-query";
import {
  accountsPageSchema,
  type AccountDto,
  type CompanyDto,
} from "@erp/core/contracts/master-data";
import { masterRequest } from "../master-data-client.ts";
import type { T } from "./trade-master-types.ts";

const ACCOUNT_PAGE_SIZE = 500;

function isPlainAccount(account: AccountDto): boolean {
  return account.active && account.contraOf === null;
}
function isGeneralAccount(account: AccountDto, ...categories: AccountDto["category"][]): boolean {
  return (
    isPlainAccount(account) &&
    account.purpose === "general" &&
    account.controlModule === null &&
    categories.includes(account.category)
  );
}
const isExpenseAccount = (account: AccountDto) => isGeneralAccount(account, "EXPENSE");
const pickableAccount = {
  inventoryAccount: (account: AccountDto) =>
    isPlainAccount(account) &&
    account.purpose === "control" &&
    account.controlModule === "INVENTORY",
  cogsAccount: isExpenseAccount,
  shrinkageAccount: isExpenseAccount,
  overageAccount: (account: AccountDto) => isGeneralAccount(account, "EXPENSE", "REVENUE"),
};
export type PickedAccountField = keyof typeof pickableAccount;
export function isPickedAccountField(field: string): field is PickedAccountField {
  return field in pickableAccount;
}

export async function allAccounts(company: string, signal: AbortSignal): Promise<AccountDto[]> {
  const items: AccountDto[] = [];
  let cursor = "";
  do {
    const page = await masterRequest(
      `/api/v1/accounts?company=${encodeURIComponent(company)}&limit=${ACCOUNT_PAGE_SIZE}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`,
      accountsPageSchema,
      { signal },
    );
    items.push(...page.items);
    cursor = page.nextCursor ?? "";
  } while (cursor);
  return items;
}

type SelectProps = {
  id: string;
  value: string;
  onChange: (event: { target: { value: string } }) => void;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

/** Offers only accounts that fit the role; a saved code outside the list stays selectable. */
export function AccountPicker({
  field,
  company,
  props,
  t,
}: {
  field: PickedAccountField;
  company: CompanyDto;
  props: SelectProps;
  t: T;
}) {
  // Nested under the accounts page key so its invalidation after a save also refreshes this list.
  const accounts = useQuery({
    queryKey: ["accounts", company.code, "trade-picker"],
    queryFn: ({ signal }) => allAccounts(company.code, signal),
    refetchOnMount: true,
  });
  const options = (accounts.data ?? []).filter(pickableAccount[field]);
  const savedElsewhere = props.value && !options.some((item) => item.code === props.value);
  const errorId = `${props.id}-accounts-error`;
  return (
    <>
      <select
        {...props}
        required
        aria-busy={accounts.isFetching || undefined}
        aria-describedby={describedBy(props["aria-describedby"], accounts.isError && errorId)}
      >
        <option value="">{t(placeholderKey(accounts, options.length))}</option>
        {savedElsewhere && <option value={props.value}>{props.value}</option>}
        {options.map((item) => (
          <option key={item.code} value={item.code}>
            {item.code} · {item.name}
          </option>
        ))}
      </select>
      {accounts.isError && (
        <p role="alert" id={errorId} className="ui-master-error">
          {t("trade.accountsUnavailable")}{" "}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void accounts.refetch()}
          >
            {t("master.retry")}
          </button>
        </p>
      )}
    </>
  );
}

function placeholderKey(
  { status }: { status: "pending" | "error" | "success" },
  optionCount: number,
): "master.loading" | "trade.noEligibleAccount" | "trade.chooseAccount" {
  if (status === "pending") return "master.loading";
  if (status === "success" && optionCount === 0) return "trade.noEligibleAccount";
  return "trade.chooseAccount";
}

function describedBy(...ids: (string | false | undefined)[]): string | undefined {
  return ids.filter(Boolean).join(" ") || undefined;
}
