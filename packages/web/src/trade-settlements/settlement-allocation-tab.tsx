import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { TradeSettlementCommandDto } from "@erp/core/contracts/trade-documents";
import { FastTab } from "../ui/components/index.tsx";
import { useCurrencyReads } from "../trade-money.ts";
import type { Money, T } from "./settlement-model.ts";
import { settlementTotals, withoutItems } from "./settlement-items.ts";
import { SettlementMissingNotice, useSettledMissing } from "./settlement-missing-notice.tsx";
import { SettlementRow, SettlementSpacerRow } from "./settlement-row.tsx";
import { SettlementKpis, SettlementTableHead } from "./settlement-table-parts.tsx";
import { SettlementListToolbar } from "./settlement-list-toolbar.tsx";
import type { OpenItems } from "./use-open-items.ts";

type SettlementAllocationTabProps = {
  t: T;
  money: Money;
  company: CompanyDto;
  command: TradeSettlementCommandDto;
  locked: boolean;
  openItems: OpenItems;
  onChange: (next: TradeSettlementCommandDto) => void;
};

export function SettlementAllocationTab(props: SettlementAllocationTabProps) {
  const { t, money, company, command, locked, openItems, onChange } = props;
  const { page, rows, scroll, virtual, virtualizer, measured, visible } = openItems;
  const firstSelected = rows.find((item) => item.itemId === command.items[0]?.itemId);
  const { due, allocated } = settlementTotals(command.items, rows);
  const missing = useSettledMissing(command.items, rows, page);
  useCurrencyReads(
    company,
    rows.map((row) => row.currency),
  );
  const removeMissing = () => onChange({ ...command, items: withoutItems(command.items, missing) });
  return (
    <FastTab id="tset-allocation" title={t("tset.allocation")}>
      <SettlementListToolbar t={t} onRefresh={() => void page.refetch()} />
      <fieldset disabled={locked} className="tset-allocation">
        <p className="tset-hint">{t("tset.minorHint")}</p>
        <SettlementKpis
          t={t}
          money={money}
          unknown={missing.length > 0 ? "tset.notOpen" : undefined}
          entries={[
            [`trade.${command.side}`, due],
            ["tset.allocated", allocated],
            ["tset.remaining", due - allocated],
          ]}
        />
        <SettlementMissingNotice t={t} count={missing.length} onRemove={removeMissing} />
        <div className="grid-wrap accounts-scroll" ref={scroll}>
          <table className="grid" aria-label={t("tset.select")}>
            <SettlementTableHead
              t={t}
              keys={[
                "tset.select",
                "tinv.party",
                "tinv.externalInvoice",
                "tset.remaining",
                "tset.amount",
                "tset.discount",
              ]}
            />
            <tbody>
              {virtual && measured[0]?.start ? (
                <SettlementSpacerRow height={measured[0].start} />
              ) : null}
              {visible.map(({ row, index }) => {
                if (!row) return null;
                return (
                  <SettlementRow
                    key={row.itemId}
                    t={t}
                    money={money}
                    row={row}
                    index={index}
                    command={command}
                    currency={company.currency}
                    firstSelected={firstSelected}
                    onChange={onChange}
                  />
                );
              })}
              {virtual && measured.length > 0 && (
                <SettlementSpacerRow
                  height={virtualizer.getTotalSize() - (measured.at(-1)?.end ?? 0)}
                />
              )}
            </tbody>
          </table>
        </div>
        {page.hasNextPage && (
          <button
            type="button"
            className="btn btn-secondary"
            disabled={page.isFetchingNextPage}
            onClick={() => void page.fetchNextPage()}
          >
            {t("master.loadMore")}
          </button>
        )}
      </fieldset>
    </FastTab>
  );
}
