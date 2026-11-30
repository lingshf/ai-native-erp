// INV-09 (design/inventory-design.md §15.3, §15.7): the reads that know about returns and credits.
import type { InventoryGroupRef, InventoryLaterGroups } from "@erp/core/application";
import { type InventoryMovement, inventoryMovementRow } from "./inventory-rows.ts";
import { int, str } from "./trade-document-rows.ts";
import type { Connection } from "./types.ts";

type Reader = Pick<Connection, "query">;

/** R5: a movement stops counting once reversed; the reversals themselves never count. */
const notReversed =
  "NOT EXISTS (SELECT 1 FROM inventory_movements r WHERE r.reverses_sequence=m.sequence)";
/** §15.7: an invoice group is its original movements, a credit group its returns. */
const notSelf = {
  document: "NOT (m.credit_id IS NULL AND m.document_id=?)",
  credit: "m.credit_id IS NOT ?",
} as const;

/**
 * R5/R6: the other groups with a valid receipt, issue or return of the products after
 * `afterSequence`, first movement first. Returns share their invoice's document_id, so groups are
 * keyed by credit first and the invoice's own credits stay later groups of it.
 */
export async function inventoryLaterGroups(
  connection: Reader,
  query: {
    readonly company: string;
    readonly products: readonly string[];
    readonly afterSequence: number;
    readonly fromDate: string;
    readonly self: InventoryGroupRef;
    readonly limit: number;
  },
): Promise<InventoryLaterGroups> {
  const { company, products, afterSequence, fromDate, self, limit } = query;
  const rows = await connection.query(
    `SELECT CASE WHEN m.credit_id IS NULL THEN 'document' ELSE 'credit' END AS group_kind, coalesce(m.credit_id,m.document_id) AS group_id FROM inventory_movements m WHERE m.company_id=? AND m.product_id IN (${products.map(() => "?").join(",")}) AND m.accounting_date>=? AND m.sequence>? AND ${notSelf[self.kind]} AND m.kind IN ('receipt','issue','purchase_return','sales_return') AND ${notReversed} GROUP BY group_kind, group_id ORDER BY MIN(m.sequence) LIMIT ?`,
    [company, ...products, fromDate, afterSequence, self.id, limit],
  );
  const idsOf = (kind: InventoryGroupRef["kind"]) =>
    rows.filter((row) => row.group_kind === kind).map((row) => str(row.group_id));
  return { documents: idsOf("document"), credits: idsOf("credit") };
}

/** Every return and return reversal of one credit note, in posting order. */
export async function inventoryMovementsOfCredit(
  connection: Reader,
  company: string,
  creditId: string,
): Promise<InventoryMovement[]> {
  const rows = await connection.query(
    "SELECT * FROM inventory_movements WHERE company_id=? AND credit_id=? ORDER BY sequence",
    [company, creditId],
  );
  return rows.map(inventoryMovementRow);
}

/** §15.3: the quantity returned from each source movement by returns not reversed. */
export async function inventoryReturnedQuantities(
  connection: Reader,
  company: string,
  sourceSequences: readonly number[],
): Promise<ReadonlyMap<number, number>> {
  if (!sourceSequences.length) return new Map();
  const rows = await connection.query(
    `SELECT m.source_sequence, SUM(m.quantity_micros) AS returned FROM inventory_movements m WHERE m.company_id=? AND m.source_sequence IN (${sourceSequences.map(() => "?").join(",")}) AND ${notReversed} GROUP BY m.source_sequence`,
    [company, ...sourceSequences],
  );
  return new Map(rows.map((row) => [int(row.source_sequence), int(row.returned)]));
}
