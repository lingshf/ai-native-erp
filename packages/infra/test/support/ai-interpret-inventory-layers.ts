import Database from "better-sqlite3";

// AI-15 (D995) AC 3 and the AC 10 bench: a stock product cloned from `from` and written straight
// into the posted ledger, as inventory-page-fixture.ts does — `open` layers with quantity left,
// received a day apart from 2026-01-01, after `exhausted` layers that one issue each used up.
// Layer `at` (0-based, in receipt order) holds 1 unit (or `micros[at]`) at (at + 1) × 100 minor units. No vitest
// import: the bench runs this under plain Node.
const unit = 1_000_000;

/** The day layer `at` is received: 2026-01-01 plus `at` days. */
export const layerDay = (at: number) =>
  new Date(Date.UTC(2026, 0, 1 + at)).toISOString().slice(0, 10);

export interface LayeredProduct {
  readonly company: string;
  /** An existing stock product with a posted receipt: the clone source and its anchor line. */
  readonly from: string;
  readonly code: string;
  readonly open: number;
  readonly exhausted: number;
  /** Quantity micros of layer `at`; 1 unit when absent. */
  readonly micros?: readonly bigint[];
}

function cloneProduct(db: Database.Database, { company, from, code }: LayeredProduct) {
  const columns = db
    .prepare("SELECT name FROM pragma_table_info('trade_products')")
    .pluck()
    .all() as string[];
  const values = columns.map((column) =>
    column === "code" ? "?" : column === "name" ? "? AS name" : column,
  );
  db.prepare(
    `INSERT INTO trade_products(${columns.join(",")}) SELECT ${values.join(",")} FROM trade_products WHERE company_id=? AND code=?`,
  ).run(code, `Layered ${code}`, company, from);
}

export function seedLayeredProduct(filename: string, product: LayeredProduct) {
  const { company, from, code, open, exhausted, micros = [] } = product;
  const db = new Database(filename);
  try {
    db.transaction(() => {
      cloneProduct(db, product);
      const source = db
        .prepare(
          "SELECT document_id,line_id,journal_id FROM inventory_movements WHERE company_id=? AND product_id=? AND kind='receipt' LIMIT 1",
        )
        .get(company, from) as Record<string, unknown>;
      const move = db.prepare(
        "INSERT INTO inventory_movements(company_id,kind,product_id,accounting_date,document_id,line_id,quantity_micros,cost_minor,journal_id) VALUES(?,?,?,?,?,?,?,?,?) RETURNING sequence",
      );
      const layer = db.prepare(
        "INSERT INTO inventory_layers(company_id,sequence,product_id,inventory_account,original_quantity_micros,original_cost_minor,remaining_quantity_micros,remaining_cost_minor) SELECT company_id,@sequence,code,inventory_account,@quantity,@cost,@quantity,@cost FROM trade_products WHERE company_id=@company AND code=@code",
      );
      const useUp = db.prepare(
        "UPDATE inventory_layers SET remaining_quantity_micros=0,remaining_cost_minor=0 WHERE company_id=? AND sequence=?",
      );
      for (let at = 0; at < open + exhausted; at++) {
        const day = layerDay(at);
        const cost = (at + 1) * 100;
        const quantity = micros[at] ?? unit;
        const moved = (kind: string) =>
          move
            .pluck()
            .get(
              company,
              kind,
              code,
              day,
              source.document_id,
              source.line_id,
              quantity,
              cost,
              source.journal_id,
            ) as number;
        const sequence = moved("receipt");
        layer.run({ sequence, code, quantity, cost, company });
        if (at >= exhausted) continue;
        moved("issue");
        useUp.run(company, sequence);
      }
    })();
    db.pragma("wal_checkpoint(TRUNCATE)");
  } finally {
    db.close();
  }
}
