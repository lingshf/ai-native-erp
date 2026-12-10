import { Fragment, useRef } from "react";
import { useVirtualizer, type Range, type VirtualItem } from "@tanstack/react-virtual";
import type { AccountDto, CompanyDto } from "@erp/core/contracts/master-data";
import type { Language } from "../ui/index.ts";
import { Badge } from "../ui/components/index.tsx";
import type { T } from "./account-messages.ts";
import {
  AccountInterpret,
  AccountInterpretNote,
  type RowSlot,
  useRowPanel,
} from "./account-interpret.tsx";

const columns = [
  "master.code",
  "master.name",
  "master.category",
  "master.active",
  "master.edit",
] as const;

/**
 * Virtual rows keep the open ✦ row mounted, so scrolling never closes its panel (D1104 ⑤). The
 * overscanned window is spelled out here: importing the library's default extractor would grow the
 * shared `_esm.js` chunk for every route.
 */
function keepRow(index: number) {
  return ({ startIndex, endIndex, overscan, count }: Range) => {
    const first = Math.max(startIndex - overscan, 0);
    const last = Math.min(endIndex + overscan, count - 1);
    const shown = Array.from({ length: Math.max(last - first + 1, 0) }, (_, at) => first + at);
    return index < 0 || shown.includes(index) ? shown : [...shown, index].sort((a, b) => a - b);
  };
}

/** Rendered rows, each with the unrendered height above it, so a pinned row keeps the scroll geometry. */
function windowRows(rows: readonly AccountDto[], items: readonly VirtualItem[]) {
  return items.map((item, at) => ({
    account: rows[item.index],
    index: item.index,
    gap: item.start - (items[at - 1]?.end ?? 0),
  }));
}

function Spacer({ height }: { height: number }) {
  if (height <= 0) return null;
  return (
    // biome-ignore lint/a11y/noAriaHiddenOnFocusable: Empty native spacer rows contain no focus targets.
    <tr aria-hidden="true">
      <td colSpan={5} style={{ height, padding: 0 }} />
    </tr>
  );
}

/** One account row; a built-in account's Edit is read-only in a teaching company, its ✦ is not. */
function AccountRow({
  account,
  index,
  company,
  teaching,
  language,
  t,
  edit,
  slot,
}: {
  account: AccountDto;
  index: number;
  company: CompanyDto;
  teaching: boolean;
  language: Language;
  t: T;
  edit: (account: AccountDto) => void;
  slot: RowSlot;
}) {
  const locked = account.builtin && company.closeMode === "monthly-teaching";
  return (
    <tr aria-rowindex={index + 2} style={{ height: 44 }}>
      <td>{account.code}</td>
      <td>
        {account.name}
        {account.builtin && <small className="acct-builtin"> · {t("master.builtin")}</small>}
      </td>
      <td>{t(`master.category.${account.category}`)}</td>
      <td>
        {account.active ? (
          <Badge tone="success">{t("master.active")}</Badge>
        ) : (
          <span className="badge">{t("master.inactive")}</span>
        )}
      </td>
      <td style={{ whiteSpace: "nowrap" }}>
        <button
          type="button"
          className="btn btn-subtle btn-sm"
          disabled={locked}
          title={locked ? t("master.readonly") : undefined}
          onClick={() => edit(account)}
          aria-label={`${t("master.edit")} ${account.code}`}
        >
          {t("master.edit")}
        </button>{" "}
        <AccountInterpret {...{ company, account, teaching, language, slot }} />
      </td>
    </tr>
  );
}

export function AccountRows({
  rows,
  company,
  teaching,
  language,
  t,
  edit,
}: {
  rows: readonly AccountDto[];
  company: CompanyDto;
  teaching: boolean;
  language: Language;
  t: T;
  edit: (account: AccountDto) => void;
}) {
  const scroll = useRef<HTMLElement>(null);
  const slot = useRowPanel(company.code, rows);
  const { panel } = slot;
  const virtual = rows.length > 100;
  const virtualizer = useVirtualizer({
    count: virtual ? rows.length : 0,
    getScrollElement: () => scroll.current,
    estimateSize: () => 44,
    overscan: 5,
    rangeExtractor: keepRow(rows.findIndex((row) => row.code === panel?.code)),
  });
  const measured = virtualizer.getVirtualItems();
  const visible = virtual
    ? windowRows(rows, measured)
    : rows.map((account, index) => ({ account, index, gap: 0 }));
  const after = virtual ? virtualizer.getTotalSize() - (measured.at(-1)?.end ?? 0) : 0;
  return (
    <div className="card">
      <AccountInterpretNote panel={panel} rows={rows} language={language} />
      <section
        ref={scroll}
        className="grid-wrap acct-scroll"
        aria-label={t("master.title")}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: Named virtual scroll regions must stay keyboard-focusable.
        tabIndex={0}
      >
        <table className="grid" aria-label={t("master.title")} aria-rowcount={rows.length + 1}>
          <thead>
            <tr>
              {columns.map((key) => (
                <th
                  key={key}
                  scope="col"
                  style={key === "master.edit" ? { width: 176 } : undefined}
                >
                  {t(key)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map(({ account, index, gap }) => (
              <Fragment key={account.code}>
                <Spacer height={gap} />
                <AccountRow {...{ account, index, company, teaching, language, t, edit, slot }} />
              </Fragment>
            ))}
            <Spacer height={after} />
          </tbody>
        </table>
        {rows.length === 0 && <p className="empty-state">{t("master.empty")}</p>}
      </section>
    </div>
  );
}
