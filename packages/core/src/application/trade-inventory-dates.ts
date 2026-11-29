import type { TradeInventoryRepository } from "./trade-inventory-repository.ts";
import { INVENTORY_DATE_ORDER, TradeInventoryError } from "./trade-inventory-errors.ts";

/**
 * R1–R4: a new movement may not be dated before the high-water of any product it moves. The
 * rejection names the earliest date every product accepts.
 */
export async function assertInventoryDate(
  repo: Pick<TradeInventoryRepository, "inventoryHighWater">,
  company: string,
  products: readonly string[],
  day: string,
): Promise<void> {
  if (!products.length) return;
  const highWater = await repo.inventoryHighWater(company, products);
  const earliestDate = [...highWater.values()].reduce(
    (max, date) => (date > max ? date : max),
    day,
  );
  if (earliestDate > day)
    throw new TradeInventoryError(INVENTORY_DATE_ORDER, "accountingDate", { earliestDate });
}
