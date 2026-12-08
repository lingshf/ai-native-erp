import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Language } from "../ui/index.ts";
import type { CompanyMoney } from "../trade-money.ts";
import type { OrderFilter } from "../trade-order-link.ts";
import { FastTab } from "../ui/components/index.tsx";
import type { Order, T } from "./order-model.ts";
import { OrderList } from "./order-list.tsx";
import { OrderLookup } from "./order-lookup.tsx";
import { OrderView } from "./order-view.tsx";

type OrderBrowseProps = {
  company: CompanyDto;
  language: Language;
  teaching: boolean;
  money: CompanyMoney;
  t: T;
  saved: Order | null;
  opened: Parameters<typeof OrderLookup>[0]["request"];
  params: URLSearchParams;
  onFilter: (filter: OrderFilter) => void;
  onOpen: (orderId: string, edit: boolean) => void;
  onBack: () => void;
};

/** Below the entry form: the just-saved order, the order list and the order lookup. */
export function OrderBrowse(props: OrderBrowseProps) {
  const { saved, opened, params, onFilter, onOpen, onBack, ...view } = props;
  return (
    <>
      {saved && (
        <FastTab id="tord-saved" title={view.t("tord.savedTitle")} summary={saved.orderId}>
          <OrderView order={saved} {...view} />
        </FastTab>
      )}
      <OrderList
        company={view.company}
        language={view.language}
        teaching={view.teaching}
        money={view.money}
        t={view.t}
        params={params}
        onFilter={onFilter}
        onOpen={(orderId) => onOpen(orderId, true)}
      />
      <OrderLookup
        {...view}
        request={opened}
        onLookup={(orderId) => onOpen(orderId, false)}
        onBack={onBack}
      />
    </>
  );
}
