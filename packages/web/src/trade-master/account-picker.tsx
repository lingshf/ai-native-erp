import { useQuery } from "@tanstack/react-query";
import { accountsPageSchema, type AccountDto, type CompanyDto } from "@erp/core/contracts";
import { masterRequest } from "../master-data-client.ts";
import type { T } from "./trade-master-types.ts";

const ACCOUNT_PAGE_SIZE = 500;

function isPlainAccount(account: AccountDto): boolean {
  return account.active && account.contraOf === null;
}
const pickableAccount = {
  inventoryAccount: (account: AccountDto) =>
    isPlainAccount(account) &&
    account.purpose === "control" &&
    account.controlModule === "INVENTORY",
  cogsAccount: (account: AccountDto) =>
    isPlainAccount(account) &&
    account.purpose === "general" &&
    account.category === "EXPENSE" &&
    account.controlModule === null,
};
export type PickedAccountField = keyof typeof pickableAccount;
export function isPickedAccountField(field: string): field is PickedAccountField {
  return field in pickableAccount;
}

async function allAccounts(company: string, signal: AbortSignal): Promise<AccountDto[]> {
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
  const accounts = useQuery({
    queryKey: ["trade-product-accounts", company.code],
    queryFn: ({ signal }) => allAccounts(company.code, signal),
  });
  const options = (accounts.data ?? []).filter(pickableAccount[field]);
  const savedElsewhere = props.value && !options.some((item) => item.code === props.value);
  return (
    <select {...props} required aria-busy={accounts.isPending || undefined}>
      <option value="">{t("trade.chooseAccount")}</option>
      {savedElsewhere && <option value={props.value}>{props.value}</option>}
      {options.map((item) => (
        <option key={item.code} value={item.code}>
          {item.code} · {item.name}
        </option>
      ))}
    </select>
  );
}
