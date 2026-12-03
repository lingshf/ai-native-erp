-- PERF-AGE (D871, D874; design/tasks/PERF-AGE-trade-ageing-cache.md). For every month end in which
-- an open item changed, how much its settlements and action changes have reduced it so far and how
-- many there were, so trade reads take one index lookup per item instead of summing them. The read
-- balance is the item's original amount minus the reduction, exactly as the summing query computed
-- it (D874 ①). Derived only: the AFTER INSERT triggers below keep it in the writing transaction (the
-- source tables are insert-only), and nothing else writes it. Later rows are updated when an event
-- is back-dated, so it has no no-update trigger.
CREATE TABLE open_item_month_balances (
  company_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  month TEXT NOT NULL CHECK(length(month)=7),
  reduced_gross_minor INTEGER NOT NULL,
  reduced_net_minor INTEGER NOT NULL,
  reduced_tax_minor INTEGER NOT NULL,
  event_count INTEGER NOT NULL CHECK(event_count>=0),
  PRIMARY KEY(company_id,item_id,month)
) WITHOUT ROWID;
-- One row per change of an item in an action's receipt: the before/after differences the trade
-- report subtracts, read by the full path so SQLite parses each record once.
CREATE VIEW open_item_action_changes AS
  SELECT i.company_id,i.item_id,i.action_id,a.accounting_date,
    json_extract(a.record,c.fullkey||'.before.remainingGross')-json_extract(a.record,c.fullkey||'.after.remainingGross') gross,
    json_extract(a.record,c.fullkey||'.before.remainingNet')-json_extract(a.record,c.fullkey||'.after.remainingNet') net,
    json_extract(a.record,c.fullkey||'.before.remainingTax')-json_extract(a.record,c.fullkey||'.after.remainingTax') tax
  FROM trade_action_items i JOIN trade_actions a ON a.company_id=i.company_id AND a.action_id=i.action_id,
    json_each(a.record,'$.receipt.changes') c
  WHERE json_extract(a.record,c.fullkey||'.before.itemId')=i.item_id;
-- Backfill (as 030): the opening month and every event month per item, reductions summed in order.
WITH events AS (
  SELECT company_id,item_id,substr(accounting_date,1,7) month,applied_gross_minor gross,
    applied_net_minor net,applied_tax_minor tax,1 n FROM settlements
  UNION ALL
  SELECT company_id,item_id,substr(accounting_date,1,7),gross,net,tax,1 FROM open_item_action_changes
  UNION ALL
  SELECT company_id,item_id,substr(accounting_date,1,7),0,0,0,0 FROM open_items
), months AS (
  SELECT company_id,item_id,month,coalesce(sum(gross),0) gross,coalesce(sum(net),0) net,
    coalesce(sum(tax),0) tax,sum(n) n FROM events GROUP BY company_id,item_id,month
)
INSERT INTO open_item_month_balances
  SELECT company_id,item_id,month,sum(gross) OVER w,sum(net) OVER w,sum(tax) OVER w,sum(n) OVER w
  FROM months WHERE EXISTS (SELECT 1 FROM open_items o WHERE o.company_id=months.company_id
    AND o.item_id=months.item_id)
  WINDOW w AS (PARTITION BY company_id,item_id ORDER BY month ROWS UNBOUNDED PRECEDING);
CREATE TRIGGER open_item_month_balances_opening AFTER INSERT ON open_items BEGIN
  INSERT INTO open_item_month_balances VALUES(NEW.company_id,NEW.item_id,
    substr(NEW.accounting_date,1,7),0,0,0,0);
END;
-- An event in month M first gives M a row (carrying the last earlier row, or nothing reduced), then
-- adds to M and every later row: a back-dated event updates all rows after it.
CREATE TRIGGER open_item_month_balances_settlement AFTER INSERT ON settlements BEGIN
  INSERT INTO open_item_month_balances
    SELECT NEW.company_id,NEW.item_id,substr(NEW.accounting_date,1,7),g,n,t,c FROM (
      SELECT reduced_gross_minor g,reduced_net_minor n,reduced_tax_minor t,event_count c,month k
        FROM open_item_month_balances WHERE company_id=NEW.company_id AND item_id=NEW.item_id
        AND month<substr(NEW.accounting_date,1,7)
      UNION ALL SELECT 0,0,0,0,''
    ) WHERE NOT EXISTS (SELECT 1 FROM open_item_month_balances WHERE company_id=NEW.company_id
      AND item_id=NEW.item_id AND month=substr(NEW.accounting_date,1,7))
    ORDER BY k DESC LIMIT 1;
  UPDATE open_item_month_balances SET reduced_gross_minor=reduced_gross_minor+NEW.applied_gross_minor,
    reduced_net_minor=reduced_net_minor+NEW.applied_net_minor,
    reduced_tax_minor=reduced_tax_minor+NEW.applied_tax_minor,event_count=event_count+1
  WHERE company_id=NEW.company_id AND item_id=NEW.item_id AND month>=substr(NEW.accounting_date,1,7);
END;
-- trade_action_items rows follow their trade_actions row (foreign key), so the record is readable.
-- Links without a change of this item add no row and no event, as in the trade report.
CREATE TRIGGER open_item_month_balances_action AFTER INSERT ON trade_action_items WHEN EXISTS (
  SELECT 1 FROM open_item_action_changes WHERE company_id=NEW.company_id
    AND action_id=NEW.action_id AND item_id=NEW.item_id
) BEGIN
  INSERT INTO open_item_month_balances
    SELECT NEW.company_id,NEW.item_id,e.month,g,n,t,c FROM (
      SELECT substr(accounting_date,1,7) month FROM trade_actions
        WHERE company_id=NEW.company_id AND action_id=NEW.action_id) e,
      (SELECT reduced_gross_minor g,reduced_net_minor n,reduced_tax_minor t,event_count c,month k
        FROM open_item_month_balances WHERE company_id=NEW.company_id AND item_id=NEW.item_id
        AND month<(SELECT substr(accounting_date,1,7) FROM trade_actions
          WHERE company_id=NEW.company_id AND action_id=NEW.action_id)
      UNION ALL SELECT 0,0,0,0,'')
    WHERE NOT EXISTS (SELECT 1 FROM open_item_month_balances b WHERE b.company_id=NEW.company_id
      AND b.item_id=NEW.item_id AND b.month=e.month)
    ORDER BY k DESC LIMIT 1;
  UPDATE open_item_month_balances SET (reduced_gross_minor,reduced_net_minor,reduced_tax_minor,
    event_count)=(SELECT reduced_gross_minor+coalesce(sum(gross),0),
      reduced_net_minor+coalesce(sum(net),0),reduced_tax_minor+coalesce(sum(tax),0),
      event_count+count(*) FROM open_item_action_changes WHERE company_id=NEW.company_id
      AND action_id=NEW.action_id AND item_id=NEW.item_id)
  WHERE company_id=NEW.company_id AND item_id=NEW.item_id AND month>=(SELECT
    substr(accounting_date,1,7) FROM trade_actions WHERE company_id=NEW.company_id
    AND action_id=NEW.action_id);
END;