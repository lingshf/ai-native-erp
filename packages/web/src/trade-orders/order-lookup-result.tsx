import { lazy, Suspense } from "react";
import type { RefObject } from "react";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { CompanyMoney } from "../trade-money.ts";
import type { Preferences } from "../ui/index.ts";
import { Badge } from "../ui/components/index.tsx";
import type { T, Order } from "./order-model.ts";
import { OrderView } from "./order-view.tsx";

const AiDrafted = lazy(() => import("../ai-drafted.tsx"));

export function OrderLookupResult({
  result,
  sectionRef,
  company,
  language,
  teaching,
  money,
  t,
}: {
  result: Order;
  sectionRef: RefObject<HTMLElement | null>;
  company: CompanyDto;
  language: Preferences["language"];
  teaching: boolean;
  money: CompanyMoney;
  t: T;
}) {
  return (
    <section
      className="tord-lookup-result"
      aria-label={t("tord.lookupTitle")}
      ref={sectionRef}
      tabIndex={-1}
    >
      <h4>
        {t("tord.lookupTitle")} <Badge tone="info">{result.orderId}</Badge>
        {result.aiFilled && (
          <Suspense fallback={null}>
            <AiDrafted language={language} />
          </Suspense>
        )}
      </h4>
      <OrderView
        order={result}
        company={company}
        language={language}
        teaching={teaching}
        money={money}
        t={t}
      />
    </section>
  );
}
