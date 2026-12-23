import { type ReactNode, useState } from "react";
import type { InventoryCountDto } from "@erp/core/contracts/inventory-counts";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Language } from "../../ui/index.ts";
import type { InventoryText } from "../../ui/inventory-labels.ts";
import { MessageBar } from "../../ui/components/index.tsx";
import { localToday } from "../../ui/this-month.ts";
import { formatMinor } from "../../reports-data.ts";
import { useModalDialog } from "../use-modal-dialog.ts";
import { CountRejection } from "./count-rejection.tsx";
import { isDay } from "./count-draft.ts";
import { type PostingAction, useCountPreview, useCountWrite } from "./use-counts.ts";

type DialogProps = {
  company: CompanyDto;
  language: Language;
  t: InventoryText;
  count: InventoryCountDto;
  close: () => void;
};

function CountDialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const dialog = useModalDialog(close);
  return (
    <dialog aria-modal="true" aria-label={title} className="inventory-detail" {...dialog}>
      <header className="inventory-detail-head">
        <h3>{title}</h3>
      </header>
      <div className="inventory-detail-body">{children}</div>
    </dialog>
  );
}

type Preview = ReturnType<typeof useCountPreview>;

function JournalPreview({
  company,
  language,
  t,
  preview,
}: Omit<DialogProps, "close" | "count"> & { preview: Preview }) {
  const journal = preview.data?.journal?.journals[0];
  const money = (minor: number) => formatMinor(minor, language, company.scale);
  if (preview.isError) return <CountRejection t={t} company={company.code} error={preview.error} />;
  if (!preview.data) return null;
  const { shortage, surplus } = preview.data.summary;
  return (
    <>
      <p id="count-summary">
        {t("inv.count.summary", {
          shortage: shortage.lines,
          shortageCost: money(shortage.costMinor),
          surplus: surplus.lines,
          surplusCost: money(surplus.costMinor),
        })}
      </p>
      {journal ? (
        <div className="grid-wrap">
          <table className="grid" aria-labelledby="count-summary">
            <thead>
              <tr>
                <th scope="col">{t("inv.layer.account")}</th>
                <th scope="col" className="num">
                  {t("journal.debit")}
                </th>
                <th scope="col" className="num">
                  {t("journal.credit")}
                </th>
              </tr>
            </thead>
            <tbody>
              {journal.lines.map((line) => (
                <tr key={`${line.account}:${JSON.stringify(line.dimensions)}:${line.debit}`}>
                  <td>{line.account}</td>
                  <td className="num">{line.debit ? money(line.debit) : ""}</td>
                  <td className="num">{line.credit ? money(line.credit) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>{t("inv.count.noJournal")}</p>
      )}
    </>
  );
}

const confirmKey = {
  approve: "inv.count.confirmApprove",
  cancel: "inv.count.confirmCancel",
} as const;

/**
 * Approve or cancel (§16.12): accounting date, the journal it would post and the confirm button.
 * Approve also needs the simulated-approval acknowledgement; until then its button stays focusable
 * (aria-disabled) so a screen reader can still reach it and its reason.
 */
export function PostingDialog({ action, ...props }: DialogProps & { action: PostingAction }) {
  const { company, t, count, close } = props;
  const [accountingDate, setDate] = useState(localToday());
  const [acknowledged, setAcknowledged] = useState(action === "cancel");
  const ready = acknowledged && isDay(accountingDate);
  const preview = useCountPreview(company.code, count.countId, action, accountingDate, ready);
  const write = useCountWrite(company.code);
  const blocked = !ready || !preview.data || write.isPending;
  const confirm = () => {
    if (blocked || !preview.data) return;
    const fingerprint = preview.data.fingerprint;
    write.mutate(
      { kind: action, count: count.countId, accountingDate, fingerprint },
      { onSuccess: close, onError: () => void preview.refetch() },
    );
  };
  return (
    <CountDialog title={`${t(confirmKey[action])} · ${count.number}`} close={close}>
      {action === "approve" && (
        <MessageBar tone="warning">
          <p id="count-banner">{t("inv.count.simulatedBanner")}</p>
          <label>
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(event) => setAcknowledged(event.target.checked)}
            />{" "}
            {t("inv.count.acknowledge")}
          </label>
        </MessageBar>
      )}
      <div className="field">
        <label htmlFor="count-accounting-date">{t("inv.count.accountingDate")}</label>
        <input
          id="count-accounting-date"
          type="date"
          value={accountingDate}
          onChange={(event) => setDate(event.target.value)}
        />
      </div>
      <JournalPreview {...props} preview={preview} />
      {write.isError && <CountRejection t={t} company={company.code} error={write.error} />}
      <div className="actions">
        <button type="button" className="btn btn-secondary" onClick={close}>
          {t("inv.detail.close")}
        </button>
        <button
          type="button"
          className="btn btn-primary"
          aria-disabled={blocked}
          aria-describedby={action === "approve" ? "count-banner" : undefined}
          onClick={confirm}
        >
          {t(confirmKey[action])}
        </button>
      </div>
    </CountDialog>
  );
}

/** Reject (§16.12): a reason is required, 1–200 characters, not only spaces. */
export function RejectDialog({ company, t, count, close }: DialogProps) {
  const [reason, setReason] = useState("");
  const write = useCountWrite(company.code);
  const valid = reason.trim() !== "" && reason.length <= 200;
  const confirm = () =>
    valid && write.mutate({ kind: "reject", count: count.countId, reason }, { onSuccess: close });
  return (
    <CountDialog title={`${t("inv.count.confirmReject")} · ${count.number}`} close={close}>
      <div className="field">
        <label htmlFor="count-reason">{t("inv.count.reason")}</label>
        <textarea
          id="count-reason"
          required
          maxLength={200}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </div>
      {write.isError && <CountRejection t={t} company={company.code} error={write.error} />}
      <div className="actions">
        <button type="button" className="btn btn-secondary" onClick={close}>
          {t("inv.detail.close")}
        </button>
        <button
          type="button"
          className="btn btn-primary"
          aria-disabled={!valid || write.isPending}
          onClick={confirm}
        >
          {t("inv.count.confirmReject")}
        </button>
      </div>
    </CountDialog>
  );
}
