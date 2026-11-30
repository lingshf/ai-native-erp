-- INV-09 (design/inventory-design.md §15.4; D699, D700). Rebuilds inventory_movements with the
-- return kinds and the credit_id / source_sequence columns. The executor runs this script with
-- deferred foreign keys and checks inventory_movements and every table referencing it afterwards
-- (migrations.ts, rebuildingParent). inventory_layers and inventory_consumptions keep their rows;
-- only their triggers that read inventory_movements are replaced.

-- §15.4 D700 step 1: triggers reading the old table would block the rename below.
DROP TRIGGER inventory_layers_receipt;
DROP TRIGGER inventory_consumptions_issue;

-- §15.4 D699 kinds and columns; D700 step 2: the new table, copied by the original sequence.
CREATE TABLE inventory_movements_new (
  sequence INTEGER PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES ledger_companies(company_id),
  kind TEXT NOT NULL CHECK(kind IN ('receipt','issue','receipt_reversal','issue_reversal',
    'purchase_return','sales_return','purchase_return_reversal','sales_return_reversal')),
  product_id TEXT NOT NULL,
  accounting_date TEXT NOT NULL CHECK(length(accounting_date)=10),
  document_id TEXT NOT NULL,
  line_id TEXT NOT NULL,
  quantity_micros INTEGER NOT NULL CHECK(typeof(quantity_micros)='integer' AND quantity_micros>0),
  cost_minor INTEGER NOT NULL CHECK(typeof(cost_minor)='integer' AND cost_minor>=0),
  journal_id TEXT NOT NULL,
  reverses_sequence INTEGER UNIQUE REFERENCES inventory_movements(sequence),
  credit_id TEXT,
  source_sequence INTEGER REFERENCES inventory_movements(sequence),
  CHECK((kind IN ('receipt_reversal','issue_reversal','purchase_return_reversal','sales_return_reversal'))=(reverses_sequence IS NOT NULL)),
  CHECK((kind IN ('purchase_return','sales_return','purchase_return_reversal','sales_return_reversal'))=(credit_id IS NOT NULL)),
  CHECK((kind IN ('purchase_return','sales_return'))=(source_sequence IS NOT NULL)),
  FOREIGN KEY(company_id,product_id) REFERENCES trade_products(company_id,code),
  FOREIGN KEY(company_id,document_id,line_id) REFERENCES trade_document_lines(company_id,document_id,line_id),
  FOREIGN KEY(company_id,journal_id) REFERENCES journal_entries(company_id,id),
  FOREIGN KEY(company_id,credit_id) REFERENCES trade_item_sources(company_id,item_id)
);
INSERT INTO inventory_movements_new(sequence,company_id,kind,product_id,accounting_date,document_id,line_id,
  quantity_micros,cost_minor,journal_id,reverses_sequence)
SELECT sequence,company_id,kind,product_id,accounting_date,document_id,line_id,
  quantity_micros,cost_minor,journal_id,reverses_sequence FROM inventory_movements ORDER BY sequence;

-- §15.4 D700 step 3: drop the old table and take its name (self references now point here).
-- With foreign keys on, DROP TABLE first deletes every old row and seeks each one's children by
-- the single referencing column; these three indexes, dropped after the rename, make each lookup
-- a seek instead of a scan (the layer and consumption keys lead with company_id).
CREATE INDEX inventory_rebuild_layers ON inventory_layers(sequence);
CREATE INDEX inventory_rebuild_consumptions ON inventory_consumptions(movement_sequence);
CREATE INDEX inventory_rebuild_sources ON inventory_movements_new(source_sequence);
DROP TABLE inventory_movements;
ALTER TABLE inventory_movements_new RENAME TO inventory_movements;
DROP INDEX inventory_rebuild_layers;
DROP INDEX inventory_rebuild_consumptions;
DROP INDEX inventory_rebuild_sources;

-- §15.4 "其他列、外键与两个索引": the two 021 indexes, unchanged.
CREATE INDEX inventory_movements_product_date ON inventory_movements(company_id,product_id,accounting_date,sequence);
CREATE INDEX inventory_movements_document ON inventory_movements(company_id,document_id,sequence);
-- §15.4 D699 new indexes: a credit's returns (cancel) and the returns of one source (cumulative quantity).
CREATE INDEX inventory_movements_credit ON inventory_movements(company_id,credit_id,sequence) WHERE credit_id IS NOT NULL;
CREATE INDEX inventory_movements_source ON inventory_movements(company_id,source_sequence) WHERE source_sequence IS NOT NULL;

-- §15.4 "不可改、不可删" and the stock-product rule: the 021 triggers, unchanged.
CREATE TRIGGER inventory_movements_stock_product BEFORE INSERT ON inventory_movements
WHEN NOT EXISTS (SELECT 1 FROM trade_products WHERE company_id=NEW.company_id AND code=NEW.product_id AND type='stock')
BEGIN SELECT RAISE(ABORT,'inventory movement needs a stock product'); END;
CREATE TRIGGER inventory_movements_no_update BEFORE UPDATE ON inventory_movements BEGIN SELECT RAISE(ABORT,'immutable inventory evidence'); END;
CREATE TRIGGER inventory_movements_no_delete BEFORE DELETE ON inventory_movements BEGIN SELECT RAISE(ABORT,'immutable inventory evidence'); END;

-- §15.4 "冲回来源": every *_reversal reverses its kind without the suffix, in the same company,
-- product and credit.
CREATE TRIGGER inventory_movements_reversal_source BEFORE INSERT ON inventory_movements
WHEN NEW.reverses_sequence IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM inventory_movements WHERE sequence=NEW.reverses_sequence AND company_id=NEW.company_id
    AND product_id=NEW.product_id AND credit_id IS NEW.credit_id
    AND kind=CASE NEW.kind
      WHEN 'receipt_reversal' THEN 'receipt'
      WHEN 'issue_reversal' THEN 'issue'
      WHEN 'purchase_return_reversal' THEN 'purchase_return'
      ELSE 'sales_return'
    END
)
BEGIN SELECT RAISE(ABORT,'inventory reversal must reverse a movement of its kind'); END;

-- §15.4 "来源一致": a return comes from its own line's receipt (purchase) or issue (sales) in the
-- same company; the single-column foreign key only proves the source row exists.
CREATE TRIGGER inventory_movements_return_source BEFORE INSERT ON inventory_movements
WHEN NEW.source_sequence IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM inventory_movements WHERE sequence=NEW.source_sequence AND company_id=NEW.company_id
    AND product_id=NEW.product_id AND document_id=NEW.document_id AND line_id=NEW.line_id
    AND kind=CASE NEW.kind WHEN 'purchase_return' THEN 'receipt' ELSE 'issue' END
)
BEGIN SELECT RAISE(ABORT,'inventory return must come from a movement of its line'); END;

-- §15.4 "层的初始化": a layer starts as its receipt, or as a sales return into an account the
-- source issue consumed from.
CREATE TRIGGER inventory_layers_receipt BEFORE INSERT ON inventory_layers
WHEN NEW.remaining_quantity_micros IS NOT NEW.original_quantity_micros
  OR NEW.remaining_cost_minor IS NOT NEW.original_cost_minor
  OR NOT EXISTS (
    SELECT 1 FROM inventory_movements m WHERE m.sequence=NEW.sequence AND m.company_id=NEW.company_id
      AND m.product_id=NEW.product_id AND m.quantity_micros=NEW.original_quantity_micros AND m.cost_minor=NEW.original_cost_minor
      AND (m.kind='receipt' OR (m.kind='sales_return' AND EXISTS (
        SELECT 1 FROM inventory_consumptions c WHERE c.company_id=m.company_id
          AND c.movement_sequence=m.source_sequence AND c.inventory_account=NEW.inventory_account
      )))
  )
BEGIN SELECT RAISE(ABORT,'inventory layer must start as its receipt or sales return'); END;

-- §15.4 "消耗": an issue consumes any layer of its product; a purchase return only its source layer.
CREATE TRIGGER inventory_consumptions_issue BEFORE INSERT ON inventory_consumptions
WHEN NOT EXISTS (
  SELECT 1 FROM inventory_movements m JOIN inventory_layers l ON l.company_id=m.company_id AND l.product_id=m.product_id
  WHERE m.sequence=NEW.movement_sequence AND m.company_id=NEW.company_id
    AND l.sequence=NEW.layer_sequence AND l.inventory_account=NEW.inventory_account
    AND (m.kind='issue' OR (m.kind='purchase_return' AND m.source_sequence=NEW.layer_sequence))
)
BEGIN SELECT RAISE(ABORT,'inventory consumption must be an issue of the layer product and account, or a purchase return of its source layer'); END;
