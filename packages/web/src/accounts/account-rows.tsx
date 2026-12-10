import { Fragment } from "react";
import type { AccountDto, CompanyDto } from "@erp/core/contracts/master-data";
import type { Language } from "../ui/index.ts";
import { Badge } from "../ui/components/index.tsx";
import type { T } from "./account-messages.ts";
import { AccountInterpret, AccountInterpretNote, type RowSlot } from "./account-interpret.tsx";
import type { AccountWindow } from "./account-window.ts";

const columns = [
  "master.code",
  "master.name",
  "master.category",
  "master.active",
  "master.edit",
] as const;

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

/** The chart table: `view` is the page's row window, `slot` its single open ✦ panel. */
export function AccountRows({
  rows,
  company,
  teaching,
  language,
  t,
  edit,
  slot,
  view,
}: {
  rows: readonly AccountDto[];
  company: CompanyDto;
  teaching: boolean;
  language: Language;
  t: T;
  edit: (account: AccountDto) => void;
  slot: RowSlot;
  view: AccountWindow;
}) {
  const { panel } = slot;
  const { scroll, visible, after } = view;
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
