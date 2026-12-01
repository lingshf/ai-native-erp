import { useState } from "react";
import type { InventoryCountDto } from "@erp/core/contracts/inventory-counts";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Language } from "../../ui/index.ts";
import type { InventoryText } from "../../ui/inventory-labels.ts";
import { Badge, MessageBar } from "../../ui/components/index.tsx";
import { MasterDataFailure } from "../../master-data-client.ts";
import { formatMinor } from "../../reports-data.ts";
import { formatMicros } from "../inventory-format.ts";
import { Paged } from "../paged.tsx";
import { PostingDialog, RejectDialog } from "./count-dialogs.tsx";
import { type Draft, fromFixed, newDraft } from "./count-draft.ts";
import { signedMicros } from "./count-grid.tsx";
import { statusKey } from "./count-list.tsx";
import { readCountLines, useCount, useCountLines } from "./use-counts.ts";

type DetailProps = {
  company: CompanyDto;
  language: Language;
  t: InventoryText;
  countId: string;
  onBack: () => void;
  onCopy: (draft: Draft) => void;
};
type Parts = Omit<DetailProps, "countId" | "onBack" | "onCopy"> & { count: InventoryCountDto };
type Open = "approve" | "reject" | "cancel" | null;
const tones = {
  submitted: "warning",
  posted: "success",
  rejected: "danger",
  cancelled: "info",
} as const;

/** The submit and every later event, with the simulated role that made it (§16.12). */
function CountEvents({ t, count }: Parts) {
  const submitted = {
    kind: "submitted",
    recordedAt: count.recordedAt,
    receiptKey: "submit",
    accountingDate: null,
    reason: null,
  } as const;
  const rows = [submitted, ...count.events].map((event) => ({
    key: event.receiptKey,
    preparer: event.kind === "submitted",
    what: t(statusKey(event.kind === "approved" ? "posted" : event.kind)),
    at: event.recordedAt,
    date: event.accountingDate,
    reason: event.reason,
  }));
  return (
    <section aria-labelledby="count-events-title">
      <h4 id="count-events-title">{t("inv.count.events")}</h4>
      <ul>
        {rows.map((row) => (
          <li key={row.key}>
            {t(row.preparer ? "inv.count.role.preparer" : "inv.count.role.approver")} · {row.what} ·{" "}
            {row.at.slice(0, 19).replace("T", " ")}
            {row.date && ` · ${t("inv.count.accountingDate")} ${row.date}`}
            {row.reason && ` · ${t("inv.count.reason")}: ${row.reason}`}
          </li>
        ))}
      </ul>
    </section>
  );
}

function CountLines({ company, language, t, count }: Parts) {
  const [only, setOnly] = useState(false);
  const { pages, rows } = useCountLines(company.code, count.countId, only);
  const columns = [
    "inv.count.book",
    "inv.count.counted",
    "inv.count.difference",
    "inv.count.surplusCost",
  ] as const;
  return (
    <section aria-labelledby="count-lines-title">
      <h4 id="count-lines-title">{t("inv.count.lines")}</h4>
      <label>
        <input type="checkbox" checked={only} onChange={(event) => setOnly(event.target.checked)} />{" "}
        {t("inv.count.onlyDifferences")}
      </label>
      <Paged
        language={language}
        loading={t("master.loading")}
        pages={pages}
        rowCount={rows.length}
        empty={t("inv.count.empty")}
      >
        <div className="grid-wrap">
          <table className="grid" aria-labelledby="count-lines-title">
            <thead>
              <tr>
                <th scope="col">{t("inv.product")}</th>
                {columns.map((key) => (
                  <th key={key} scope="col" className="num">
                    {t(key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((line) => (
                <tr key={line.lineNo}>
                  <th scope="row">{line.product}</th>
                  <td className="num">{formatMicros(line.bookQuantityMicros, language)}</td>
                  <td className="num">{formatMicros(line.countedQuantityMicros, language)}</td>
                  <td className="num">
                    {signedMicros(line.countedQuantityMicros - line.bookQuantityMicros, language)}
                  </td>
                  <td className="num">
                    {line.surplusCostMinor === null
                      ? "—"
                      : formatMinor(line.surplusCostMinor, language, company.scale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Paged>
    </section>
  );
}

/** A rejected count's lines as a fresh draft on the same count date (§16.12 "copy as new draft"). */
async function copyOf(company: CompanyDto, count: InventoryCountDto): Promise<Draft> {
  const lines = await readCountLines(company.code, count.countId);
  return newDraft(
    count.countDate,
    lines.map((line) => ({
      product: line.product,
      name: "",
      book: line.bookQuantityMicros,
      counted: fromFixed(line.countedQuantityMicros, 6),
      surplusCost:
        line.surplusCostMinor === null ? "" : fromFixed(line.surplusCostMinor, company.scale),
    })),
  );
}

/** Buttons from the count's state as the API returns it; the DTO has no action list. */
function CountActions({
  t,
  state,
  onOpen,
  onCopy,
}: {
  t: InventoryText;
  state: InventoryCountDto["state"];
  onOpen: (open: Open) => void;
  onCopy: () => void;
}) {
  const buttons = {
    submitted: [
      ["inv.count.approve", () => onOpen("approve")],
      ["inv.count.reject", () => onOpen("reject")],
    ],
    posted: [["inv.count.cancel", () => onOpen("cancel")]],
    rejected: [["inv.count.copy", onCopy]],
    cancelled: [],
  } as const;
  return (
    <div className="actions">
      {buttons[state].map(([key, onClick], index) => (
        <button
          key={key}
          type="button"
          className={`btn ${index ? "btn-secondary" : "btn-primary"}`}
          onClick={onClick}
        >
          {t(key)}
        </button>
      ))}
    </div>
  );
}

function CountHeader({ t, count }: Parts) {
  const facts = [
    ["inv.count.countDate", count.countDate],
    ["inv.count.accountingDate", count.accountingDate ?? "—"],
    ["inv.count.lines", count.lineCount],
    ["inv.count.differences", count.differenceCount],
    ["inv.count.note", count.note || "—"],
  ] as const;
  return (
    <>
      <h3>
        {count.number} <Badge tone={tones[count.state]}>{t(statusKey(count.state))}</Badge>
      </h3>
      <dl className="inventory-facts">
        {facts.map(([key, value]) => (
          <div key={key}>
            <dt>{t(key)}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

export function CountDetail({ countId, onBack, onCopy, ...parts }: DetailProps) {
  const { company, t } = parts;
  const count = useCount(company.code, countId);
  const [open, setOpen] = useState<Open>(null);
  const [copyError, setCopyError] = useState(false);
  const back = (
    <button type="button" className="btn btn-secondary" onClick={onBack}>
      {t("inv.count.back")}
    </button>
  );
  if (count.isPending) return <p role="status">{t("master.loading")}</p>;
  if (count.isError) {
    const missing = count.error instanceof MasterDataFailure && count.error.status === 404;
    return (
      <MessageBar tone="danger" role="alert">
        <p>{missing ? `${t("inv.count.notFound")} · ${countId}` : t("master.error")}</p>
        {back}
      </MessageBar>
    );
  }
  const props = { ...parts, count: count.data };
  const copy = () => copyOf(company, count.data).then(onCopy, () => setCopyError(true));
  return (
    <section className="inventory-detail-body" aria-label={count.data.number}>
      <div className="actions">{back}</div>
      <CountHeader {...props} />
      <CountActions t={t} state={count.data.state} onOpen={setOpen} onCopy={() => void copy()} />
      {copyError && (
        <MessageBar tone="danger" role="alert">
          <p>{t("master.error")}</p>
        </MessageBar>
      )}
      <CountEvents {...props} />
      <CountLines {...props} />
      {open === "reject" && <RejectDialog {...props} close={() => setOpen(null)} />}
      {(open === "approve" || open === "cancel") && (
        <PostingDialog key={open} {...props} action={open} close={() => setOpen(null)} />
      )}
    </section>
  );
}
