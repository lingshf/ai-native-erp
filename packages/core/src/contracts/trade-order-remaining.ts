// AI-16 (D1008): the one "still to invoice" formula and the one TINV-03 status rule, shared by the
// order page, the `tradeOrder` interpretation and the stored-status recomputation. Re-exported by
// contracts/trade-documents.ts so the browser reaches it through a subpath it already imports.

const MICROS = 1_000_000n;

/** A contract decimal (at most 6 fraction digits, no sign) as exact millionths. */
const decimalMicros = (value: string) => {
  const [whole = "0", fraction = ""] = value.split(".");
  return BigInt(whole) * MICROS + BigInt(fraction.padEnd(6, "0"));
};

/**
 * Ordered quantity less the invoiced quantity (already net of credit notes, TINV-09), in micros.
 * Negative when a line is invoiced past its ordered quantity.
 */
export function orderLineRemainingMicros(quantity: string, invoicedQuantity: string): bigint {
  return decimalMicros(quantity) - decimalMicros(invoicedQuantity);
}

/** `orderLineRemainingMicros` as a signed decimal string without trailing zeros. */
export function orderLineRemaining(quantity: string, invoicedQuantity: string): string {
  const micros = orderLineRemainingMicros(quantity, invoicedQuantity);
  const size = micros < 0n ? -micros : micros;
  const fraction = (size % MICROS).toString().padStart(6, "0").replace(/0+$/u, "");
  const text = fraction ? `${size / MICROS}.${fraction}` : `${size / MICROS}`;
  return micros < 0n ? `-${text}` : text;
}

/** TINV-03: none = nothing invoiced on any line; full = every line invoiced up to its ordered quantity. */
export function tradeOrderInvoicingStatus(
  lines: readonly { readonly ordered: bigint; readonly invoiced: bigint }[],
): "none" | "partial" | "full" {
  if (lines.every((line) => line.invoiced === 0n)) return "none";
  return lines.every((line) => line.invoiced >= line.ordered) ? "full" : "partial";
}
