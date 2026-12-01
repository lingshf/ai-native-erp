import type { TradeDocumentRepository } from "@erp/core/application";
import type { TradeConfig } from "@erp/core/domain";
import { tradeConfigRow, tradeConfigSnapshot, tradeTables } from "./trade-master.ts";
import type { Connection } from "./types.ts";

export function tradeConfigLookups(
  db: Pick<Connection, "query">,
): Pick<TradeDocumentRepository, "tradeConfigsByCodes"> {
  return {
    async tradeConfigsByCodes(company, kind, codes, at) {
      if (!codes.length) return [];
      const list = codes.map(() => "?").join(",");
      if (at !== undefined) {
        // One read for all codes: each code's latest snapshot recorded by `at`, as tradeConfig(at).
        const rows = await db.query(
          `SELECT snapshot FROM (SELECT config_key,snapshot,ROW_NUMBER() OVER (PARTITION BY config_key ORDER BY recorded_at DESC,revision DESC) AS n FROM trade_config_history WHERE company_id=? AND kind=? AND config_key IN(${list}) AND recorded_at<=?) WHERE n=1 ORDER BY config_key`,
          [company, kind, ...codes, at],
        );
        return rows.map((row) => tradeConfigSnapshot(row.snapshot) as TradeConfig<typeof kind>);
      }
      const rows = await db.query(
        `SELECT * FROM ${tradeTables[kind]} WHERE company_id=? AND code IN(${list}) ORDER BY code`,
        [company, ...codes],
      );
      return rows.map((row) => tradeConfigRow(kind, row) as TradeConfig<typeof kind>);
    },
  };
}
