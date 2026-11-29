-- INV-01a (design/inventory-design.md §3, §7; D644, D655). The executor runs this script with
-- deferred foreign keys and checks trade_products and every table referencing it afterwards
-- (migrations.ts). trade_products is copied out, dropped and recreated under the same name, then
-- refilled: renaming a new table over a dropped parent leaves the deferred violations counted.
CREATE TEMP TABLE trade_products_before AS SELECT * FROM trade_products;
DROP TABLE trade_products;
CREATE TABLE trade_products (
  company_id TEXT NOT NULL REFERENCES ledger_companies(company_id),
  code TEXT NOT NULL,
  name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 160),
  active INTEGER NOT NULL CHECK(active IN (0,1)),
  revision INTEGER NOT NULL CHECK(typeof(revision)='integer' AND revision BETWEEN 1 AND 9007199254740991),
  valid_from TEXT NOT NULL,
  valid_to TEXT NOT NULL CHECK(valid_to>=valid_from),
  type TEXT NOT NULL CHECK(type IN ('expense','service','stock')),
  expense_account TEXT,
  revenue_account TEXT,
  allowed_tax_codes TEXT NOT NULL CHECK(json_valid(allowed_tax_codes) AND json_type(allowed_tax_codes)='array'),
  default_dimensions TEXT NOT NULL CHECK(json_valid(default_dimensions) AND json_type(default_dimensions)='object'),
  inventory_account TEXT,
  cogs_account TEXT,
  PRIMARY KEY(company_id,code),
  FOREIGN KEY(company_id,expense_account) REFERENCES accounts(company_id,code),
  FOREIGN KEY(company_id,revenue_account) REFERENCES accounts(company_id,code),
  FOREIGN KEY(company_id,inventory_account) REFERENCES accounts(company_id,code),
  FOREIGN KEY(company_id,cogs_account) REFERENCES accounts(company_id,code),
  CHECK((type='expense')=(expense_account IS NOT NULL)),
  CHECK((type IN ('service','stock'))=(revenue_account IS NOT NULL)),
  CHECK((type='stock')=(inventory_account IS NOT NULL)),
  CHECK((type='stock')=(cogs_account IS NOT NULL))
) WITHOUT ROWID;
CREATE INDEX trade_products_name ON trade_products(company_id,name);
INSERT INTO trade_products(company_id,code,name,active,revision,valid_from,valid_to,type,expense_account,revenue_account,allowed_tax_codes,default_dimensions)
  SELECT company_id,code,name,active,revision,valid_from,valid_to,type,expense_account,revenue_account,allowed_tax_codes,default_dimensions
  FROM trade_products_before;
DROP TABLE trade_products_before;

CREATE TABLE inventory_movements (
  sequence INTEGER PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES ledger_companies(company_id),
  kind TEXT NOT NULL CHECK(kind IN ('receipt','issue','receipt_reversal','issue_reversal')),
  product_id TEXT NOT NULL,
  accounting_date TEXT NOT NULL CHECK(length(accounting_date)=10),
  document_id TEXT NOT NULL,
  line_id TEXT NOT NULL,
  quantity_micros INTEGER NOT NULL CHECK(typeof(quantity_micros)='integer' AND quantity_micros>0),
  cost_minor INTEGER NOT NULL CHECK(typeof(cost_minor)='integer' AND cost_minor>=0),
  journal_id TEXT NOT NULL,
  reverses_sequence INTEGER UNIQUE REFERENCES inventory_movements(sequence),
  CHECK((kind IN ('receipt_reversal','issue_reversal'))=(reverses_sequence IS NOT NULL)),
  FOREIGN KEY(company_id,product_id) REFERENCES trade_products(company_id,code),
  FOREIGN KEY(company_id,document_id,line_id) REFERENCES trade_document_lines(company_id,document_id,line_id),
  FOREIGN KEY(company_id,journal_id) REFERENCES journal_entries(company_id,id)
);
CREATE INDEX inventory_movements_product_date ON inventory_movements(company_id,product_id,accounting_date,sequence);
-- Reading one invoice's movements in posting order (inventory-reads.ts) is bounded by the invoice.
CREATE INDEX inventory_movements_document ON inventory_movements(company_id,document_id,sequence);
CREATE TRIGGER inventory_movements_stock_product BEFORE INSERT ON inventory_movements
WHEN NOT EXISTS (SELECT 1 FROM trade_products WHERE company_id=NEW.company_id AND code=NEW.product_id AND type='stock')
BEGIN SELECT RAISE(ABORT,'inventory movement needs a stock product'); END;
CREATE TRIGGER inventory_movements_reversal_source BEFORE INSERT ON inventory_movements
WHEN NEW.reverses_sequence IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM inventory_movements WHERE sequence=NEW.reverses_sequence AND company_id=NEW.company_id
    AND product_id=NEW.product_id AND kind=CASE NEW.kind WHEN 'receipt_reversal' THEN 'receipt' ELSE 'issue' END
)
BEGIN SELECT RAISE(ABORT,'inventory reversal must reverse a movement of its kind'); END;
CREATE TRIGGER inventory_movements_no_update BEFORE UPDATE ON inventory_movements BEGIN SELECT RAISE(ABORT,'immutable inventory evidence'); END;
CREATE TRIGGER inventory_movements_no_delete BEFORE DELETE ON inventory_movements BEGIN SELECT RAISE(ABORT,'immutable inventory evidence'); END;

CREATE TABLE inventory_layers (
  company_id TEXT NOT NULL,
  sequence INTEGER NOT NULL REFERENCES inventory_movements(sequence),
  product_id TEXT NOT NULL,
  inventory_account TEXT NOT NULL,
  original_quantity_micros INTEGER NOT NULL CHECK(typeof(original_quantity_micros)='integer' AND original_quantity_micros>0),
  original_cost_minor INTEGER NOT NULL CHECK(typeof(original_cost_minor)='integer' AND original_cost_minor>=0),
  remaining_quantity_micros INTEGER NOT NULL CHECK(typeof(remaining_quantity_micros)='integer' AND remaining_quantity_micros BETWEEN 0 AND original_quantity_micros),
  remaining_cost_minor INTEGER NOT NULL CHECK(typeof(remaining_cost_minor)='integer' AND remaining_cost_minor BETWEEN 0 AND original_cost_minor),
  PRIMARY KEY(company_id,sequence),
  CHECK(remaining_quantity_micros>0 OR remaining_cost_minor=0),
  FOREIGN KEY(company_id,product_id) REFERENCES trade_products(company_id,code),
  FOREIGN KEY(company_id,inventory_account) REFERENCES accounts(company_id,code)
) WITHOUT ROWID;
CREATE INDEX inventory_layers_open ON inventory_layers(company_id,product_id,sequence) WHERE remaining_quantity_micros>0;
CREATE TRIGGER inventory_layers_receipt BEFORE INSERT ON inventory_layers
WHEN NEW.remaining_quantity_micros IS NOT NEW.original_quantity_micros
  OR NEW.remaining_cost_minor IS NOT NEW.original_cost_minor
  OR NOT EXISTS (
    SELECT 1 FROM inventory_movements WHERE sequence=NEW.sequence AND company_id=NEW.company_id AND kind='receipt'
      AND product_id=NEW.product_id AND quantity_micros=NEW.original_quantity_micros AND cost_minor=NEW.original_cost_minor
  )
BEGIN SELECT RAISE(ABORT,'inventory layer must start as its receipt'); END;
CREATE TRIGGER inventory_layers_remaining_only BEFORE UPDATE ON inventory_layers WHEN
  NEW.company_id IS NOT OLD.company_id OR NEW.sequence IS NOT OLD.sequence OR
  NEW.product_id IS NOT OLD.product_id OR NEW.inventory_account IS NOT OLD.inventory_account OR
  NEW.original_quantity_micros IS NOT OLD.original_quantity_micros OR
  NEW.original_cost_minor IS NOT OLD.original_cost_minor
BEGIN SELECT RAISE(ABORT,'inventory layer identity is immutable'); END;
CREATE TRIGGER inventory_layers_no_delete BEFORE DELETE ON inventory_layers BEGIN SELECT RAISE(ABORT,'immutable inventory evidence'); END;

CREATE TABLE inventory_consumptions (
  company_id TEXT NOT NULL,
  movement_sequence INTEGER NOT NULL REFERENCES inventory_movements(sequence),
  layer_sequence INTEGER NOT NULL,
  inventory_account TEXT NOT NULL,
  quantity_micros INTEGER NOT NULL CHECK(typeof(quantity_micros)='integer' AND quantity_micros>0),
  cost_minor INTEGER NOT NULL CHECK(typeof(cost_minor)='integer' AND cost_minor>=0),
  PRIMARY KEY(company_id,movement_sequence,layer_sequence),
  FOREIGN KEY(company_id,layer_sequence) REFERENCES inventory_layers(company_id,sequence),
  FOREIGN KEY(company_id,inventory_account) REFERENCES accounts(company_id,code)
) WITHOUT ROWID;
CREATE TRIGGER inventory_consumptions_issue BEFORE INSERT ON inventory_consumptions
WHEN NOT EXISTS (
  SELECT 1 FROM inventory_movements m JOIN inventory_layers l ON l.company_id=m.company_id AND l.product_id=m.product_id
  WHERE m.sequence=NEW.movement_sequence AND m.company_id=NEW.company_id AND m.kind='issue'
    AND l.sequence=NEW.layer_sequence AND l.inventory_account=NEW.inventory_account
)
BEGIN SELECT RAISE(ABORT,'inventory consumption must be an issue of the layer product and account'); END;
CREATE TRIGGER inventory_consumptions_no_update BEFORE UPDATE ON inventory_consumptions BEGIN SELECT RAISE(ABORT,'immutable inventory evidence'); END;
CREATE TRIGGER inventory_consumptions_no_delete BEFORE DELETE ON inventory_consumptions BEGIN SELECT RAISE(ABORT,'immutable inventory evidence'); END;
