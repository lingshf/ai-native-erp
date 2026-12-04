// FX-07 and FX-13b fixtures: copies of a posted foreign item made in SQL, so a test can hold
// thousands of items without posting each.
import { randomUUID } from "node:crypto";
import type { withRaw } from "./fx-amounts-fixture.ts";
import { company } from "./fx-trade-fixture.ts";

type Raw = Parameters<Parameters<typeof withRaw>[1]>[0];
const CLONED: Record<string, Record<string, string>> = {
  trade_item_sources: { external_no: "'FX07-'||(c.value->>0)" },
  open_items: { dimensions: "json_object('DEPT',c.value->>1)" },
  trade_invoice_terms: {},
  trade_control_segments: { dimension_key: "json_object('DEPT',c.value->>1)" },
  fx_item_amounts: {},
};

/** Copies of item `source`, one per [new item id, DEPT value], in every table the item lives in. */
export function cloneItem(db: Raw, source: string, clones: readonly (readonly [string, string])[]) {
  for (const [table, overrides] of Object.entries(CLONED)) {
    const columns = (db.pragma(`table_info(${table})`) as { name: string }[]).map((c) => c.name);
    const values = columns.map((name) =>
      name === "item_id" ? "c.value->>0" : (overrides[name] ?? `t.${name}`),
    );
    db.prepare(
      `INSERT INTO ${table}(${columns.join(",")}) SELECT ${values.join(",")} FROM ${table} t,
        json_each(?) c WHERE t.company_id=? AND t.item_id=?`,
    ).run(JSON.stringify(clones), company, source);
  }
}
export const cloneIds = (count: number, dept: (n: number) => string) =>
  Array.from({ length: count }, (_, n) => [randomUUID(), dept(n)] as const);
