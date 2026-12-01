import type { InventoryText, InventoryKey } from "../../ui/inventory-labels.ts";
import { MessageBar } from "../../ui/components/index.tsx";
import { MasterDataFailure } from "../../master-data-client.ts";
import { countHref } from "./count-link.ts";

type Params = Readonly<Record<string, string>>;

const issueKeys: Readonly<Record<string, InventoryKey>> = {
  INVENTORY_COUNT_COST_MISSING: "inv.issue.countCostMissing",
  INVENTORY_COUNT_ACCOUNT_MISSING: "inv.issue.countAccountMissing",
  INVENTORY_COUNT_BOOK_CHANGED: "inv.issue.countBookChanged",
  INVENTORY_COUNT_JOURNAL_TOO_LARGE: "inv.issue.countJournalTooLarge",
  INVENTORY_COUNT_STATE: "inv.issue.countState",
  INVENTORY_COUNT_PRODUCT_INVALID: "inv.issue.countProductInvalid",
  INVENTORY_DATE_ORDER: "inv.issue.dateOrder",
  INSUFFICIENT_STOCK: "inv.issue.insufficient",
  INVENTORY_CANCEL_ORDER: "inv.issue.cancelOrder",
};

/** §16.12: at most 20 products are named (the server sends the first 20), then "and N more". */
function productList(t: InventoryText, params: Params) {
  const shown = (params.products ?? "").split(",").filter(Boolean);
  const rest = Number(params.total ?? shown.length) - shown.length;
  return [shown.join(", "), rest > 0 ? t("inv.count.more", { n: rest }) : ""].join(" ").trim();
}

/** The message of a failed count request in the page language. */
export function rejectionText(t: InventoryText, error: unknown): string {
  if (!(error instanceof MasterDataFailure) || !error.detail) return t("master.error");
  if (error.detail.code === "CONFLICT") return t("inv.count.stale");
  const params = error.detail.params as Params;
  const key = issueKeys[params.reason ?? ""];
  if (!key) return t(error.status === 400 ? "inv.issue.invalid" : "master.error");
  const { state, action, account } = params;
  return t(key, {
    ...params,
    products: productList(t, params),
    ...(state ? { state: t(`inv.count.status.${state}` as InventoryKey) } : {}),
    ...(action ? { action: t(`inv.count.action.${action}` as InventoryKey) } : {}),
    ...(account ? { account: t(`inv.count.account.${account}` as InventoryKey) } : {}),
  });
}

const invoiceHref = (company: string, invoice: string) =>
  `#/trade-invoices?${new URLSearchParams({ company, invoice })}`;
const later = [
  ["laterDocuments", "inv.inventory.laterInvoices", invoiceHref],
  ["laterCredits", "inv.inventory.laterCredits", null],
  ["laterCounts", "inv.inventory.laterCounts", countHref],
] as const;

/** INVENTORY_CANCEL_ORDER: what moved the products later; invoices and counts are links. */
function LaterLists({ t, company, params }: { t: InventoryText; company: string; params: Params }) {
  return later.map(([param, title, href]) => {
    const ids = (params[param] ?? "").split(",").filter(Boolean);
    if (!ids.length) return null;
    return (
      <p key={param}>
        {t(title)}:{" "}
        {ids.map((id, index) => (
          <span key={id}>
            {index > 0 && ", "}
            {href ? <a href={href(company, id)}>{id}</a> : id}
          </span>
        ))}
      </p>
    );
  });
}

/** A rejection as an alert; a missing account also links to the product master (AC4). */
export function CountRejection({
  t,
  company,
  error,
}: {
  t: InventoryText;
  company: string;
  error: unknown;
}) {
  const params = (error instanceof MasterDataFailure ? error.detail?.params : undefined) ?? {};
  return (
    <MessageBar tone="danger" role="alert">
      <p>{rejectionText(t, error)}</p>
      <LaterLists t={t} company={company} params={params as Params} />
      {params.reason === "INVENTORY_COUNT_ACCOUNT_MISSING" && (
        <a href="#/trade">{t("inv.count.openProducts")}</a>
      )}
    </MessageBar>
  );
}
