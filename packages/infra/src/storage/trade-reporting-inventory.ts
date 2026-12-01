/**
 * Inventory subledger for the GL reconciliation (inventory design §6, INV-AC-9): the signed cost
 * of all movements up to `cutoff`, attributed to the account frozen on the layer (D655), never
 * to the product's current binding.
 *
 * - receipt / sales_return / count_surplus +, their reversals −: the account of the movement's
 *   own layer;
 * - issue / purchase_return / count_shortage −, their reversals +: the accounts of the movement's
 *   consumptions, at their cost (INV-09 design §15.4, INV-14 §16.7).
 *
 * A reversal carries the reversed movement's cost and points at it through `reverses_sequence`
 * (`writeInventoryCancel` in core `trade-inventory-cancel.ts`), so one rule serves both the
 * current cutoff and a past month end.
 */
export function inventorySubledger(company: string, cutoff: string) {
  return {
    sql: `inventory_subledger AS MATERIALIZED (
        SELECT account,sum(amount) balance FROM (
          SELECT l.inventory_account account,
            CASE WHEN m.kind IN('receipt','sales_return','count_surplus') THEN m.cost_minor ELSE -m.cost_minor END amount
          FROM inventory_movements m
          JOIN inventory_layers l ON l.company_id=m.company_id
            AND l.sequence=coalesce(m.reverses_sequence,m.sequence)
          WHERE m.company_id=? AND m.accounting_date<=? AND m.kind IN('receipt','receipt_reversal','sales_return','sales_return_reversal','count_surplus','count_surplus_reversal')
          UNION ALL
          SELECT c.inventory_account,
            CASE WHEN m.kind IN('issue','purchase_return','count_shortage') THEN -c.cost_minor ELSE c.cost_minor END
          FROM inventory_movements m
          JOIN inventory_consumptions c ON c.company_id=m.company_id
            AND c.movement_sequence=coalesce(m.reverses_sequence,m.sequence)
          WHERE m.company_id=? AND m.accounting_date<=? AND m.kind IN('issue','issue_reversal','purchase_return','purchase_return_reversal','count_shortage','count_shortage_reversal')
        ) GROUP BY account
      )`,
    values: [company, cutoff, company, cutoff],
  };
}
