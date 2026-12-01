import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Preferences } from "../ui/index.ts";
import { MessageBar } from "../ui/components/index.tsx";
import type { InventoryText } from "../ui/inventory-labels.ts";
import { InventoryDetail } from "./inventory-detail.tsx";
import { InventoryFilterBar } from "./inventory-filter.tsx";
import { type LinkChange, linkFilter, linkProduct, nextAddress } from "./inventory-link.ts";
import { InventoryList } from "./inventory-list.tsx";
import { useInventoryRows } from "./use-inventory.ts";

type WorkspaceProps = { company: CompanyDto; preferences: Preferences; t: InventoryText };

function LinkWarning({
  text,
  action,
  onAction,
}: {
  text: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <MessageBar tone="warning" role="status">
      <p>{text}</p>
      <button type="button" className="btn btn-secondary" onClick={onAction}>
        {action}
      </button>
    </MessageBar>
  );
}

/** Gives focus back to the row that opened the detail once the dialog is gone. */
function useReturnFocus(open: string | null) {
  const opener = useRef<string | null>(null);
  useEffect(() => {
    if (open !== null || opener.current === null) return;
    const rows = document.querySelectorAll<HTMLElement>("[data-product]");
    Array.from(rows)
      .find((row) => row.dataset.product === opener.current)
      ?.focus();
    opener.current = null;
  }, [open]);
  return (product: string) => {
    opener.current = product;
  };
}

/** Opens a product into the address (remembering its row) and closes it again. */
function useOpenProduct({ link, write }: Address) {
  const rememberOpener = useReturnFocus(link.product);
  return {
    open: (product: string) => {
      rememberOpener(product);
      write({ product });
    },
    close: () => write({ product: null }),
  };
}

/** The address part this page owns: applied filters, the open product, and how to change them. */
function useInventoryAddress(company: string) {
  const [params, setParams] = useSearchParams();
  const write = (change: LinkChange) => setParams(nextAddress(change), { replace: true });
  return {
    ...linkFilter(params, company),
    link: linkProduct(params),
    write,
    clear: () => write({ prefix: null, asOf: null }),
  };
}

type Address = ReturnType<typeof useInventoryAddress>;

function AddressWarnings({ t, address }: { t: InventoryText; address: Address }) {
  const { broken, link, clear, write } = address;
  return (
    <>
      {broken && (
        <LinkWarning
          text={t("inv.filterLinkInvalid")}
          action={t("inv.filter.clear")}
          onAction={clear}
        />
      )}
      {link.malformed && (
        <LinkWarning
          text={`${t("inv.deepLink.product")} · ${link.raw}`}
          action={t("inv.deepLink.dismiss")}
          onAction={() => write({ product: null })}
        />
      )}
    </>
  );
}

/** One company's inventory; filters and the open product live in the address (replace only). */
export function InventoryWorkspace({ company, preferences, t }: WorkspaceProps) {
  const address = useInventoryAddress(company.code);
  const { applied, link, write } = address;
  const { pages, rows, refresh } = useInventoryRows(company.code, applied);
  const { open, close } = useOpenProduct(address);
  return (
    <>
      <InventoryFilterBar
        key={`${applied.prefix}|${applied.asOf}`}
        t={t}
        applied={applied}
        onApply={write}
        onClear={address.clear}
        onRefresh={refresh}
      />
      <AddressWarnings t={t} address={address} />
      <InventoryList
        company={company}
        language={preferences.language}
        t={t}
        asOf={applied.asOf}
        filtered={Boolean(applied.prefix || applied.asOf)}
        pages={pages}
        rows={rows}
        onOpen={open}
      />
      {link.product && (
        <InventoryDetail
          key={link.product}
          company={company}
          preferences={preferences}
          t={t}
          product={link.product}
          asOf={applied.asOf}
          close={close}
        />
      )}
    </>
  );
}
