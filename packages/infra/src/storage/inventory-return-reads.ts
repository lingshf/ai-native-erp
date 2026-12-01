// INV-09 (design/inventory-design.md §15.3, §15.7): the reads that know about returns and credits.
import type { InventoryGroupRef, InventoryLaterGroups } from "@erp/core/application";
import { type InventoryMovement, inventoryMovementRow } from "./inventory-rows.ts";
import { int, str } from "./trade-document-rows.ts";
import type { Connection } from "./types.ts";

type Reader = Pick<Connection, "query">;

/** R5: a movement stops counting once reversed; the reversals themselves never count. */
const notReversed =
  "NOT EXISTS (SELECT 1 FROM inventory_movements r WHERE r.reverses_sequence=m.sequence)";
/**
 * §15.7, §16.8: an invoice group is its original movements, a credit group its returns, a count
 * group its count movements. Each exclusion is true (never NULL) on the other groups' rows.
 */
const notSelf = {
  document: "NOT (m.count_id IS NULL AND m.credit_id IS NULL AND m.document_id IS ?)",
  credit: "m.credit_id IS NOT ?",
  count: "m.count_id IS NOT ?",
} as const;
/** §16.8: the group of a movement, keyed by count, then credit, then invoice. */
const groupKind =
  "CASE WHEN m.count_id IS NOT NULL THEN 'count' WHEN m.credit_id IS NOT NULL THEN 'credit' ELSE 'document' END";
const candidateKinds =
  "m.kind IN ('receipt','issue','purchase_return','sales_return','count_surplus','count_shortage')";

/**
 * R5/R6: the other groups with a valid receipt, issue, return or count movement of the products
 * after `afterSequence`, first movement first. Returns share their invoice's document_id, so groups
 * are keyed by credit first and the invoice's own credits stay later groups of it; the group kind
 * is part of the key, so ids of different kinds never collide.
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
    `SELECT ${groupKind} AS group_kind, coalesce(m.count_id,m.credit_id,m.document_id) AS group_id FROM inventory_movements m WHERE m.company_id=? AND m.product_id IN (${products.map(() => "?").join(",")}) AND m.accounting_date>=? AND m.sequence>? AND ${notSelf[self.kind]} AND ${candidateKinds} AND ${notReversed} GROUP BY group_kind, group_id ORDER BY MIN(m.sequence) LIMIT ?`,
    [company, ...products, fromDate, afterSequence, self.id, limit],
  );
  const idsOf = (kind: InventoryGroupRef["kind"]) =>
    rows.filter((row) => row.group_kind === kind).map((row) => str(row.group_id));
  return { documents: idsOf("document"), credits: idsOf("credit"), counts: idsOf("count") };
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
