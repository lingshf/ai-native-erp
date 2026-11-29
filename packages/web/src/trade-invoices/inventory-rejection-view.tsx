import type { ReactNode } from "react";
import type { LabelKey } from "../ui/index.ts";
import {
  fieldId,
  invoiceLink,
  rejectionKey,
  type InventoryRejection,
} from "./inventory-rejection.ts";

type T = (key: Exclude<LabelKey, "shell.httpError">) => string;
type Fact = { label: string; value: ReactNode };

function facts(
  t: T,
  rejection: InventoryRejection,
  company: string,
  quantity: (value: string) => string,
): Fact[] {
  switch (rejection.reason) {
    case "INVENTORY_DATE_ORDER":
      return [{ label: t("tinv.inventory.earliestDate"), value: rejection.earliestDate }];
    case "INSUFFICIENT_STOCK":
      return [
        { label: t("tinv.product"), value: rejection.product },
        { label: t("tinv.inventory.available"), value: quantity(rejection.availableQuantity) },
        { label: t("tinv.inventory.required"), value: quantity(rejection.requiredQuantity) },
      ];
    case "INVENTORY_CANCEL_ORDER":
      return rejection.laterDocuments.length
        ? [{ label: t("tinv.inventory.laterInvoices"), value: laterLinks(rejection, company) }]
        : [];
    case "INVENTORY_CREDIT_UNSUPPORTED":
      return [];
  }
}

function laterLinks(rejection: { laterDocuments: string[] }, company: string) {
  return rejection.laterDocuments.map((documentId, index) => (
    <span key={documentId}>
      {index > 0 && ", "}
      <a href={invoiceLink(company, documentId)}>{documentId}</a>
    </span>
  ));
}

/** The values an inventory rejection names, under the rejection's own message. */
export function InventoryRejectionFacts({
  t,
  rejection,
  company,
  quantity,
}: {
  t: T;
  rejection: InventoryRejection;
  company: string;
  quantity: (value: string) => string;
}) {
  const list = facts(t, rejection, company, quantity);
  if (!list.length) return null;
  return (
    <p>
      {list.map((fact, index) => (
        <span key={fact.label}>
          {index > 0 && " · "}
          <strong>{fact.label}</strong> {fact.value}
        </span>
      ))}
    </p>
  );
}

/** Moves focus to the entry input the rejection points at (date or line quantity). */
export function LocateFieldButton({ t, path }: { t: T; path: string }) {
  return (
    <button
      type="button"
      className="btn btn-secondary"
      onClick={() => document.getElementById(fieldId(path))?.focus()}
    >
      {t("tinv.inventory.locate")}
    </button>
  );
}

/** The adjustments page's message for an inventory rejection (cancel or credit). */
export function adjustmentRejection(
  t: T,
  company: string,
  rejection: InventoryRejection,
): ReactNode {
  return (
    <>
      <p>{t(rejectionKey[rejection.reason])}</p>
      <InventoryRejectionFacts
        t={t}
        rejection={rejection}
        company={company}
        quantity={(value) => value}
      />
    </>
  );
}
