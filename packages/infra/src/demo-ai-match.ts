import type { SettlementMatchContext } from "@erp/core/application";

// AI-08 (D866): the demo `match` reply. First due, first settled: each open item takes
// min(remaining, amount left) until the amount is used up. Every number comes from the context.

function units(value: string, places: number): bigint {
  const [whole = "0", fraction = ""] = value.split(".");
  return BigInt(`${whole}${fraction.padEnd(places, "0")}`);
}
function text(value: bigint, places: number): string {
  const digits = value.toString().padStart(places + 1, "0");
  const cut = digits.length - places;
  return places ? `${digits.slice(0, cut)}.${digits.slice(cut)}` : digits;
}
const placesOf = (value: string) => value.split(".")[1]?.length ?? 0;

export function demoMatchAnswer(context: SettlementMatchContext): string {
  const places = Math.max(
    placesOf(context.amount),
    ...context.openItems.map((item) => placesOf(item.remainingGross)),
  );
  let left = units(context.amount, places);
  const items: { itemId: string; gross: string }[] = [];
  for (const item of context.openItems) {
    if (left <= 0n) break;
    const remaining = units(item.remainingGross, places);
    const gross = remaining < left ? remaining : left;
    items.push({ itemId: item.itemId, gross: text(gross, places) });
    left -= gross;
  }
  const total = text(units(context.amount, places) - left, places);
  const rest = text(left, places);
  const { currency } = context;
  const explanation =
    context.language === "zh"
      ? `演示建议：按到期日先到先核，选 ${items.length} 项，合计 ${total} ${currency}，本次金额剩余 ${rest} ${currency}。`
      : `Demo suggestion: first due, first settled — ${items.length} item(s), total ${total} ${currency}; ${rest} ${currency} of the amount is left.`;
  return JSON.stringify({ items, explanation });
}
