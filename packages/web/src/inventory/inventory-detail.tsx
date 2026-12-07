import { type KeyboardEvent, lazy, Suspense } from "react";
import type { InventoryBalanceDto } from "@erp/core/contracts/inventory";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Preferences } from "../ui/index.ts";
import { MessageBar } from "../ui/components/index.tsx";
import type { InventoryText } from "../ui/inventory-labels.ts";
import { MasterDataFailure } from "../master-data-client.ts";
import { formatMinor } from "../reports-data.ts";
import { formatAverageCost, formatMicros } from "./inventory-format.ts";
import { InventoryLayers } from "./inventory-layers.tsx";
import { InventoryMovements } from "./inventory-movements.tsx";
import { useInventoryBalance } from "./use-inventory.ts";
import { useModalDialog } from "./use-modal-dialog.ts";

const InventoryInterpretButton = lazy(() => import("./inventory-interpret-button.tsx"));

type DetailProps = {
  company: CompanyDto;
  preferences: Preferences;
  t: InventoryText;
  product: string;
  asOf: string;
  close: () => void;
};

function BalanceFacts({
  company,
  preferences,
  t,
  balance,
}: Pick<DetailProps, "company" | "preferences" | "t"> & {
  balance: InventoryBalanceDto;
}) {
  const { language } = preferences;
  const facts = [
    ["inv.name", balance.name],
    ["inv.quantity", formatMicros(balance.quantityMicros, language)],
    ["inv.value", formatMinor(balance.valueMinor, language, company.scale)],
    [
      "inv.averageCost",
      formatAverageCost(balance.valueMinor, balance.quantityMicros, language, company.scale),
    ],
  ] as const;
  return (
    <dl className="inventory-facts">
      {facts.map(([key, value]) => (
        <div key={key}>
          <dt>{t(key)}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function BalanceFailure({
  t,
  error,
  retry,
}: {
  t: InventoryText;
  error: unknown;
  retry: () => void;
}) {
  const notFound = error instanceof MasterDataFailure && error.status === 404;
  return (
    <MessageBar tone="danger" role="alert">
      <p>{t(notFound ? "inv.detail.notFound" : "master.error")}</p>
      {!notFound && (
        <button type="button" className="btn btn-secondary" onClick={retry}>
          {t("master.retry")}
        </button>
      )}
    </MessageBar>
  );
}

type DialogKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => void;

/** Esc inside the ✦ panel, which renders in this dialog, closes only the panel, not the detail. */
function keepOpenOnPanelEsc(onKeyDown: DialogKeyDown): DialogKeyDown {
  return (event) => {
    if (event.key === "Escape" && (event.target as Element).closest(".ai-interpret")) {
      event.preventDefault();
    } else {
      onKeyDown(event);
    }
  };
}

/** One stock product: its balance, then its movement ledger and its current cost layers. */
export function InventoryDetail({ company, preferences, t, product, asOf, close }: DetailProps) {
  const modal = useModalDialog(close);
  const dialog = { ...modal, onKeyDown: keepOpenOnPanelEsc(modal.onKeyDown) };
  const balance = useInventoryBalance(company.code, product, asOf);
  const title = t("inv.detail.title", { product });
  const parts = { company, language: preferences.language, t, product };
  return (
    <dialog aria-modal="true" aria-label={title} className="inventory-detail" {...dialog}>
      <header className="inventory-detail-head">
        <h3>{title}</h3>
        <Suspense fallback={null}>
          <InventoryInterpretButton
            key={`${product}@${asOf}`}
            company={company.code}
            product={product}
            asOf={asOf}
            teaching={preferences.teaching}
            language={preferences.language}
          />
        </Suspense>
        <button type="button" className="btn btn-secondary" onClick={close}>
          {t("inv.detail.close")}
        </button>
      </header>
      {balance.isPending && <p role="status">{t("master.loading")}</p>}
      {balance.isError && (
        <BalanceFailure t={t} error={balance.error} retry={() => void balance.refetch()} />
      )}
      {balance.isSuccess && (
        <div className="inventory-detail-body">
          <p className="ui-hint">{asOf ? t("inv.listAsOf", { day: asOf }) : t("inv.listNow")}</p>
          <BalanceFacts company={company} preferences={preferences} t={t} balance={balance.data} />
          <InventoryMovements {...parts} asOf={asOf} />
          <InventoryLayers {...parts} teaching={preferences.teaching} />
        </div>
      )}
    </dialog>
  );
}
