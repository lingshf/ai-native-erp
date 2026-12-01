-- INV-17a (D809; design/inventory-design.md §16.9). A count whose grouped journal lines are all
-- zero posts no journal: its events and movements keep journal_id NULL. inventory_movements is
-- rebuilt the 027 way with journal_id nullable for zero-cost count movements only, and the count
-- event trigger compares journals with IS. Columns, indexes and every other trigger are unchanged;
-- layers and consumptions keep their rows, only their triggers that read inventory_movements are
-- replaced. The executor checks inventory_movements and its children afterwards
-- (migrations.ts, rebuiltParentTables).

-- Rebuilt as in 027. Triggers reading the old table would block the rename.
DROP TRIGGER inventory_layers_receipt;
DROP TRIGGER inventory_consumptions_issue;

CREATE TABLE inventory_movements_new (
  sequence INTEGER PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES ledger_companies(company_id),
  kind TEXT NOT NULL CHECK(kind IN ('receipt','issue','receipt_reversal','issue_reversal',
    'purchase_return','sales_return','purchase_return_reversal','sales_return_reversal',
    'count_surplus','count_shortage','count_surplus_reversal','count_shortage_reversal')),
  product_id TEXT NOT NULL,
  accounting_date TEXT NOT NULL CHECK(length(accounting_date)=10),
  document_id TEXT,
  line_id TEXT,
  quantity_micros INTEGER NOT NULL CHECK(typeof(quantity_micros)='integer' AND quantity_micros>0),
  cost_minor INTEGER NOT NULL CHECK(typeof(cost_minor)='integer' AND cost_minor>=0),
  journal_id TEXT,
  reverses_sequence INTEGER UNIQUE REFERENCES inventory_movements(sequence),
  credit_id TEXT,
  source_sequence INTEGER REFERENCES inventory_movements(sequence),
  count_id TEXT,
  count_line_no INTEGER,
  CHECK((kind IN ('receipt_reversal','issue_reversal','purchase_return_reversal','sales_return_reversal',
    'count_surplus_reversal','count_shortage_reversal'))=(reverses_sequence IS NOT NULL)),
  CHECK((kind IN ('purchase_return','sales_return','purchase_return_reversal','sales_return_reversal'))=(credit_id IS NOT NULL)),
  CHECK((kind IN ('purchase_return','sales_return'))=(source_sequence IS NOT NULL)),
  CHECK((kind IN ('count_surplus','count_shortage','count_surplus_reversal','count_shortage_reversal'))=(count_id IS NOT NULL)),
  CHECK((count_id IS NULL)=(document_id IS NOT NULL)),
  CHECK((document_id IS NULL)=(line_id IS NULL)),
  CHECK((count_id IS NULL)=(count_line_no IS NULL)),
  -- D809: only a zero-cost count movement may go without a journal.
  CHECK(journal_id IS NOT NULL OR (count_id IS NOT NULL AND cost_minor=0)),
  FOREIGN KEY(company_id,product_id) REFERENCES trade_products(company_id,code),
  FOREIGN KEY(company_id,document_id,line_id) REFERENCES trade_document_lines(company_id,document_id,line_id),
  FOREIGN KEY(company_id,journal_id) REFERENCES journal_entries(company_id,id),
  FOREIGN KEY(company_id,credit_id) REFERENCES trade_item_sources(company_id,item_id),
  FOREIGN KEY(company_id,count_id,count_line_no) REFERENCES inventory_count_lines(company_id,count_id,line_no)
);
INSERT INTO inventory_movements_new(sequence,company_id,kind,product_id,accounting_date,document_id,line_id,
  quantity_micros,cost_minor,journal_id,reverses_sequence,credit_id,source_sequence,count_id,count_line_no)
SELECT sequence,company_id,kind,product_id,accounting_date,document_id,line_id,
  quantity_micros,cost_minor,journal_id,reverses_sequence,credit_id,source_sequence,count_id,count_line_no
FROM inventory_movements ORDER BY sequence;

-- As in 023: these indexes make each child lookup of DROP TABLE a seek; dropped after the rename.
CREATE INDEX inventory_rebuild_layers ON inventory_layers(sequence);
CREATE INDEX inventory_rebuild_consumptions ON inventory_consumptions(movement_sequence);
CREATE INDEX inventory_rebuild_sources ON inventory_movements_new(source_sequence);
DROP TABLE inventory_movements;
ALTER TABLE inventory_movements_new RENAME TO inventory_movements;
DROP INDEX inventory_rebuild_layers;
DROP INDEX inventory_rebuild_consumptions;
DROP INDEX inventory_rebuild_sources;

CREATE INDEX inventory_movements_product_date ON inventory_movements(company_id,product_id,accounting_date,sequence);
CREATE INDEX inventory_movements_document ON inventory_movements(company_id,document_id,sequence);
CREATE INDEX inventory_movements_credit ON inventory_movements(company_id,credit_id,sequence) WHERE credit_id IS NOT NULL;
CREATE INDEX inventory_movements_source ON inventory_movements(company_id,source_sequence) WHERE source_sequence IS NOT NULL;
-- §16.7: a count's movements in posting order (cancel).
CREATE INDEX inventory_movements_count ON inventory_movements(company_id,count_id,sequence) WHERE count_id IS NOT NULL;

-- The 027 triggers; only inventory_movements_count_event changes (IS).
CREATE TRIGGER inventory_movements_stock_product BEFORE INSERT ON inventory_movements
WHEN NOT EXISTS (SELECT 1 FROM trade_products WHERE company_id=NEW.company_id AND code=NEW.product_id AND type='stock')
BEGIN SELECT RAISE(ABORT,'inventory movement needs a stock product'); END;
CREATE TRIGGER inventory_movements_no_update BEFORE UPDATE ON inventory_movements BEGIN SELECT RAISE(ABORT,'immutable inventory evidence'); END;
CREATE TRIGGER inventory_movements_no_delete BEFORE DELETE ON inventory_movements BEGIN SELECT RAISE(ABORT,'immutable inventory evidence'); END;
CREATE TRIGGER inventory_movements_return_source BEFORE INSERT ON inventory_movements
WHEN NEW.source_sequence IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM inventory_movements WHERE sequence=NEW.source_sequence AND company_id=NEW.company_id
    AND product_id=NEW.product_id AND document_id=NEW.document_id AND line_id=NEW.line_id
    AND kind=CASE NEW.kind WHEN 'purchase_return' THEN 'receipt' ELSE 'issue' END
)
BEGIN SELECT RAISE(ABORT,'inventory return must come from a movement of its line'); END;

-- §16.7 "冲回": every *_reversal reverses its kind without the suffix, in the same company,
-- product, credit and count.
CREATE TRIGGER inventory_movements_reversal_source BEFORE INSERT ON inventory_movements
WHEN NEW.reverses_sequence IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM inventory_movements WHERE sequence=NEW.reverses_sequence AND company_id=NEW.company_id
    AND product_id=NEW.product_id AND credit_id IS NEW.credit_id AND count_id IS NEW.count_id
    AND kind=CASE NEW.kind
      WHEN 'receipt_reversal' THEN 'receipt'
      WHEN 'issue_reversal' THEN 'issue'
      WHEN 'purchase_return_reversal' THEN 'purchase_return'
      WHEN 'sales_return_reversal' THEN 'sales_return'
      WHEN 'count_surplus_reversal' THEN 'count_surplus'
      ELSE 'count_shortage'
    END
)
BEGIN SELECT RAISE(ABORT,'inventory reversal must reverse a movement of its kind'); END;
-- §16.7 "商品一致": a count movement moves the product of its count line.
CREATE TRIGGER inventory_movements_count_product BEFORE INSERT ON inventory_movements
WHEN NEW.count_id IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM inventory_count_lines WHERE company_id=NEW.company_id AND count_id=NEW.count_id
    AND line_no=NEW.count_line_no AND product_id=NEW.product_id
)
BEGIN SELECT RAISE(ABORT,'inventory count movement must move its count line product'); END;
-- §16.2, §16.7 "批准守卫": a count movement needs the approved event of its journal, a count
-- reversal the cancelled one. D809: compared with IS, so a journal-less event admits journal-less
-- movements and nothing else.
CREATE TRIGGER inventory_movements_count_event BEFORE INSERT ON inventory_movements
WHEN NEW.count_id IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM inventory_count_events WHERE company_id=NEW.company_id AND count_id=NEW.count_id
    AND journal_id IS NEW.journal_id
    AND kind=CASE WHEN NEW.reverses_sequence IS NULL THEN 'approved' ELSE 'cancelled' END
)
BEGIN SELECT RAISE(ABORT,'inventory count movement needs the count event of its journal'); END;

-- §16.7 "层的初始化": a layer starts as its receipt, as a count surplus, or as a sales return into
-- an account the source issue consumed from.
CREATE TRIGGER inventory_layers_receipt BEFORE INSERT ON inventory_layers
WHEN NEW.remaining_quantity_micros IS NOT NEW.original_quantity_micros
  OR NEW.remaining_cost_minor IS NOT NEW.original_cost_minor
  OR NOT EXISTS (
    SELECT 1 FROM inventory_movements m WHERE m.sequence=NEW.sequence AND m.company_id=NEW.company_id
      AND m.product_id=NEW.product_id AND m.quantity_micros=NEW.original_quantity_micros AND m.cost_minor=NEW.original_cost_minor
      AND (m.kind IN ('receipt','count_surplus') OR (m.kind='sales_return' AND EXISTS (
        SELECT 1 FROM inventory_consumptions c WHERE c.company_id=m.company_id
          AND c.movement_sequence=m.source_sequence AND c.inventory_account=NEW.inventory_account
      )))
  )
BEGIN SELECT RAISE(ABORT,'inventory layer must start as its receipt or sales return'); END;

-- §16.7 "消耗": an issue or count shortage consumes any layer of its product; a purchase return
-- only its source layer.
CREATE TRIGGER inventory_consumptions_issue BEFORE INSERT ON inventory_consumptions
WHEN NOT EXISTS (
  SELECT 1 FROM inventory_movements m JOIN inventory_layers l ON l.company_id=m.company_id AND l.product_id=m.product_id
  WHERE m.sequence=NEW.movement_sequence AND m.company_id=NEW.company_id
    AND l.sequence=NEW.layer_sequence AND l.inventory_account=NEW.inventory_account
    AND (m.kind IN ('issue','count_shortage') OR (m.kind='purchase_return' AND m.source_sequence=NEW.layer_sequence))
)
BEGIN SELECT RAISE(ABORT,'inventory consumption must be an issue of the layer product and account, or a purchase return of its source layer'); END;
