import { useState } from "react";
import type { BankAdjustmentRequest } from "@erp/core/contracts/bank-closing";
import { useModalDialog } from "../inventory/use-modal-dialog.ts";
import { decimalText } from "../management/page-text.ts";
import {
  type Candidate,
  type DetailLine,
  issueOfError,
  postAdjustment,
  postAdjustmentPreview,
} from "./bank-api.ts";
import type { BankText } from "./bank-labels.ts";
import { ActionError } from "./bank-shared.tsx";
import type { Shown } from "./match-candidate-table.tsx";
import { CandidateList, CrossPeriod, keyOf, useJudgedCandidates } from "./match-dialog.tsx";
import { ApprovalActions, PostingDraft, usePostingApproval } from "./posting-approval.tsx";

// FG26-C §6, §11: [Adjust] books a fee, interest or other bank-initiated line against a counter
// account; [Correct] books the one-cent difference between the line and the entry line it takes.
// Both preview the draft entry and post it only on [Approve posting].

export type PostingMode = "adjust" | "correct";
const adjustmentKinds = ["fee", "interest", "other"] as const;

interface Form {
  readonly kind: (typeof adjustmentKinds)[number];
  readonly counterAccount: string;
  /** Empty: the service's default date, the line's or the next open period's first day. */
  readonly date: string;
  readonly voucher: Candidate | undefined;
  readonly crossPeriod: boolean;
}
const blank: Form = {
  kind: "fee",
  counterAccount: "",
  date: "",
  voucher: undefined,
  crossPeriod: false,
};

function requestOf(statementId: string, lineNo: number, mode: PostingMode, form: Form) {
  const { voucher } = form;
  const request: BankAdjustmentRequest = {
    statementId,
    lineNo,
    kind: mode === "correct" ? "correction" : form.kind,
    counterAccount: form.counterAccount.trim(),
    ...(mode === "correct" && voucher
      ? { voucher: { entryId: voucher.entryId, journalLineNo: voucher.journalLineNo } }
      : {}),
    ...(form.date ? { date: form.date } : {}),
    ...(form.crossPeriod ? { confirmCrossPeriod: true } : {}),
  };
  return request;
}

/** §6 correction: the entry lines one cent from the line, one to choose. */
function VoucherPicker({
  company,
  statementId,
  lineNo,
  voucher,
  onChoose,
  locked,
  t,
  language,
}: Shown & {
  company: string;
  statementId: string;
  lineNo: number;
  voucher: Candidate | undefined;
  onChoose: (voucher: Candidate) => void;
  locked: boolean;
}) {
  const listed = useJudgedCandidates(company, statementId, lineNo, t, "cent");
  const choose = (key: string) => {
    const chosen = listed.judged.find((entry) => entry.key === key);
    if (chosen) onChoose(chosen.candidate);
  };
  return (
    <CandidateList
      listed={listed}
      chosenKey={voucher && keyOf(voucher)}
      onChoose={choose}
      locked={locked}
      none={t("bankStatement.adjust.noVoucher")}
      t={t}
      language={language}
    />
  );
}

function AdjustmentFields({
  mode,
  form,
  edit,
  locked,
  t,
}: {
  mode: PostingMode;
  form: Form;
  edit: (patch: Partial<Form>) => void;
  locked: boolean;
  t: BankText;
}) {
  return (
    <div className="ui-form-grid">
      {mode === "adjust" && (
        <label>
          {t("bankStatement.adjust.kind")}
          <select
            value={form.kind}
            disabled={locked}
            onChange={(event) => edit({ kind: event.target.value as Form["kind"] })}
          >
            {adjustmentKinds.map((kind) => (
              <option key={kind} value={kind}>
                {t(`bankStatement.adjust.kind.${kind}`)}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        {t("bankStatement.adjust.counterAccount")}
        <input
          value={form.counterAccount}
          maxLength={40}
          disabled={locked}
          onChange={(event) => edit({ counterAccount: event.target.value })}
        />
      </label>
      <label>
        {t("bankStatement.adjust.date")}
        <input
          type="date"
          value={form.date}
          disabled={locked}
          onChange={(event) => edit({ date: event.target.value })}
        />
      </label>
    </div>
  );
}

export function AdjustmentDialog({
  company,
  statementId,
  line,
  mode,
  t,
  language,
  onClose,
  onPosted,
}: Shown & {
  company: string;
  statementId: string;
  line: DetailLine;
  mode: PostingMode;
  onClose: () => void;
  onPosted: () => void;
}) {
  const dialog = useModalDialog(onClose);
  const [form, setForm] = useState(blank);
  const approval = usePostingApproval(
    (request: BankAdjustmentRequest) => postAdjustmentPreview(company, request),
    (request, confirm) => postAdjustment(company, request, confirm),
    onPosted,
  );
  const { locked, previewed } = approval;
  const edit = (patch: Partial<Form>) => {
    if (approval.edited()) setForm((current) => ({ ...current, ...patch }));
  };
  /** §6: past the window the service asks for the tick; it stays once given. */
  const crossAsked =
    form.crossPeriod || issueOfError(approval.error)?.code === "cross_period_unconfirmed";
  const previewable =
    !locked &&
    form.counterAccount.trim() !== "" &&
    (mode === "adjust" || form.voucher !== undefined);
  const amount = decimalText(line.amount, language);
  return (
    <dialog aria-modal="true" aria-labelledby="bank-posting-title" {...dialog}>
      <h2 id="bank-posting-title">
        {t(`bankStatement.${mode}.title`, { line: line.lineNo, date: line.date, amount })}
      </h2>
      {mode === "correct" && (
        <VoucherPicker
          company={company}
          statementId={statementId}
          lineNo={line.lineNo}
          voucher={form.voucher}
          onChoose={(voucher) => edit({ voucher })}
          locked={locked}
          t={t}
          language={language}
        />
      )}
      <AdjustmentFields mode={mode} form={form} edit={edit} locked={locked} t={t} />
      {crossAsked && (
        <CrossPeriod
          warning={t("bankStatement.adjust.crossPeriodHint")}
          ticked={form.crossPeriod}
          onTick={(crossPeriod) => edit({ crossPeriod })}
          locked={locked}
          t={t}
        />
      )}
      {previewed && <PostingDraft preview={previewed.preview} gapped t={t} language={language} />}
      <ActionError error={approval.error} retry={approval.retry} t={t} />
      <ApprovalActions
        previewable={previewable}
        approvable={!locked && previewed !== undefined}
        onPreview={() => approval.requestPreview(requestOf(statementId, line.lineNo, mode, form))}
        onApprove={approval.approveDraft}
        onClose={onClose}
        t={t}
      />
    </dialog>
  );
}
