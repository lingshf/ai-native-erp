/**
 * Inventory subledger for the GL reconciliation (inventory design §6, INV-AC-9): the signed cost
 * of all movements up to `cutoff`, attributed to the account frozen on the layer (D655), never
 * to the product's current binding.
 *
 * - receipt +, receipt_reversal −: the account of the receipt's layer;
 * - issue −, issue_reversal +: the accounts of the issue's consumptions, at their cost.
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
            CASE m.kind WHEN 'receipt' THEN m.cost_minor ELSE -m.cost_minor END amount
          FROM inventory_movements m
          JOIN inventory_layers l ON l.company_id=m.company_id
            AND l.sequence=coalesce(m.reverses_sequence,m.sequence)
          WHERE m.company_id=? AND m.accounting_date<=? AND m.kind IN('receipt','receipt_reversal')
          UNION ALL
          SELECT c.inventory_account,
            CASE m.kind WHEN 'issue' THEN -c.cost_minor ELSE c.cost_minor END
          FROM inventory_movements m
          JOIN inventory_consumptions c ON c.company_id=m.company_id
            AND c.movement_sequence=coalesce(m.reverses_sequence,m.sequence)
          WHERE m.company_id=? AND m.accounting_date<=? AND m.kind IN('issue','issue_reversal')
        ) GROUP BY account
      )`,
    values: [company, cutoff, company, cutoff],
  };
}
