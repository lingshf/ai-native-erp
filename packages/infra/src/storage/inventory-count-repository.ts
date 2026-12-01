// INV-17a (D806): the production count port — INV-14's count storage plus count numbering — that
// the master-data store composes into the repository its transaction hands to the work.
import type { InventoryCountRepository } from "@erp/core/application/inventory-counts";
import { inventoryCountStore } from "./inventory-counts.ts";
import type { Connection } from "./types.ts";

const lastNumber = "SELECT max(number) AS number FROM inventory_counts WHERE company_id=?";

/** `SC-` and six digits, counted per company (§16.1). */
const countNumber = (last: unknown) =>
  `SC-${String((typeof last === "string" ? Number(last.slice(3)) : 0) + 1).padStart(6, "0")}`;

export function inventoryCountRepository(db: Pick<Connection, "query">): InventoryCountRepository {
  return {
    ...inventoryCountStore(db),
    async nextCountNumber(company: string) {
      const [row] = await db.query(lastNumber, [company]);
      return countNumber(row?.number ?? null);
    },
  };
}
