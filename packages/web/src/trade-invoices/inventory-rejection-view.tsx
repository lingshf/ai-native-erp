import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { LabelKey } from "../ui/index.ts";
import type { ReturnText } from "../ui/inventory-return-labels.ts";
import {
  fieldId,
  invoicePath,
  rejectionKey,
  type InventoryRejection,
} from "./inventory-rejection.ts";

type T = (key: Exclude<LabelKey, "shell.httpError">) => string;
type Fact = { label: string; value: ReactNode };

function facts(
  t: T,
  laterCredits: string | undefined,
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
    case "INVENTORY_RETURN_LAYER_SHORT":
      return [
        { label: t("tinv.product"), value: rejection.product },
        { label: t("tinv.inventory.available"), value: quantity(rejection.available) },
        { label: t("tinv.inventory.required"), value: quantity(rejection.required) },
      ];
    case "INVENTORY_CANCEL_ORDER":
      return laterFacts(t, laterCredits, rejection, company);
    case "INVENTORY_CREDIT_UNSUPPORTED":
      return [];
  }
}

// Later credits have no detail page (§15.11), so they are listed as plain text. Only the adjustments
// page cancels, so only it passes their label; the invoice page keeps INV-12 texts out of its route.
function laterFacts(
  t: T,
  label: string | undefined,
  rejection: Extract<InventoryRejection, { reason: "INVENTORY_CANCEL_ORDER" }>,
  company: string,
): Fact[] {
  const { laterDocuments, laterCredits } = rejection;
  return [
    ...(laterDocuments.length
      ? [{ label: t("tinv.inventory.laterInvoices"), value: laterLinks(rejection, company) }]
      : []),
    ...(label && laterCredits.length ? [{ label, value: laterCredits.join(", ") }] : []),
  ];
}

// Router links, like the source order link: a native fragment link would pass the leave guard twice
// (the click, then the address change), so one accepted leave could still be refused.
function laterLinks(rejection: { laterDocuments: string[] }, company: string) {
  return rejection.laterDocuments.map((documentId, index) => (
    <span key={documentId}>
      {index > 0 && ", "}
      <Link to={invoicePath(company, documentId)}>{documentId}</Link>
    </span>
  ));
}

/** The values an inventory rejection names, under the rejection's own message. */
export function InventoryRejectionFacts({
  t,
  laterCredits,
  rejection,
  company,
  quantity,
}: {
  t: T;
  laterCredits?: string;
  rejection: InventoryRejection;
  company: string;
  quantity: (value: string) => string;
}) {
  const list = facts(t, laterCredits, rejection, company, quantity);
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

function headline(t: T, r: ReturnText, reason: InventoryRejection["reason"]) {
  switch (reason) {
    case "INVENTORY_RETURN_LAYER_SHORT":
      return r.layerShort;
    case "INVENTORY_CANCEL_ORDER":
      return r.cancelOrder;
    case "INVENTORY_CREDIT_UNSUPPORTED":
      return r.creditUnsupported;
    default:
      return t(rejectionKey[reason]);
  }
}

/** The adjustments page's message for an inventory rejection (cancel or credit). */
export function adjustmentRejection(
  t: T,
  r: ReturnText,
  company: string,
  rejection: InventoryRejection,
): ReactNode {
  return (
    <>
      <p>{headline(t, r, rejection.reason)}</p>
      <InventoryRejectionFacts
        t={t}
        laterCredits={r.laterCredits}
        rejection={rejection}
        company={company}
        quantity={(value) => value}
      />
      {/* §15.11: a restored draft's invoice was not picked from the loaded list. */}
      {rejection.reason === "INVENTORY_CREDIT_UNSUPPORTED" && (
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => document.getElementById("tadj-sourceId")?.focus()}
        >
          {r.reselect}
        </button>
      )}
    </>
  );
}
