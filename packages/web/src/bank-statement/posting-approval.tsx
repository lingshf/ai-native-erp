import { useMutation } from "@tanstack/react-query";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { Approval, PostingPreview } from "./bank-api.ts";
import type { BankText } from "./bank-labels.ts";
import { dateGap } from "./match-judgment.ts";

// FG26-C §6: an adjustment, a correction or a reversal is previewed as a draft entry, then
// approved with that preview's fingerprint. The command key is made once per preview, so [Retry]
// of a failed approval repeats the same command; editing the request discards the preview.

type Shown = { t: BankText; language: Language };

interface Previewed<R> {
  readonly request: R;
  readonly preview: PostingPreview;
  readonly commandKey: string;
}

/** Preview then approve one request; nothing re-arms either while one is in flight. */
export function usePostingApproval<R>(
  preview: (request: R) => Promise<PostingPreview>,
  approve: (request: R, approval: Approval) => Promise<unknown>,
  onPosted: () => void,
) {
  const previewing = useMutation({
    mutationFn: async (request: R): Promise<Previewed<R>> => ({
      request,
      preview: await preview(request),
      commandKey: crypto.randomUUID(),
    }),
  });
  const posting = useMutation({
    mutationFn: ({ request, preview: { fingerprint }, commandKey }: Previewed<R>) =>
      approve(request, { commandKey, fingerprint }),
    onSuccess: onPosted,
  });
  const locked = previewing.isPending || posting.isPending;
  const previewed = previewing.data;
  const requestPreview = (request: R) => {
    if (!locked) previewing.mutate(request);
  };
  const approveDraft = () => {
    if (previewed && !locked) posting.mutate(previewed);
  };
  /** An edit discards the preview and any refusal; refused while a request is in flight. */
  const edited = () => {
    if (locked) return false;
    previewing.reset();
    posting.reset();
    return true;
  };
  const failed = posting.error ? posting : previewing;
  const retry = () => {
    if (failed === posting) approveDraft();
    else if (previewing.variables !== undefined) requestPreview(previewing.variables);
  };
  return { previewed, locked, error: failed.error, retry, requestPreview, approveDraft, edited };
}

const draftColumns = ["account", "accountName", "debit", "credit"] as const;

/** The draft entry: its date (and, for a line's posting, how far from the line), its lines. */
export function PostingDraft({
  preview,
  gapped,
  t,
  language,
}: Shown & { preview: PostingPreview; gapped: boolean }) {
  const gap = gapped ? ` · ${dateGap(preview.dayGap, t).text}` : "";
  return (
    <section aria-labelledby="bank-draft">
      <h3 id="bank-draft">
        {t("bankStatement.posting.draft", { date: preview.date, sourceRef: preview.sourceRef })}
        {gap}
      </h3>
      <div className="grid-wrap">
        <table className="grid" aria-labelledby="bank-draft">
          <thead>
            <tr>
              {draftColumns.map((column) => (
                <th key={column} scope="col">
                  {t(`bankStatement.column.${column}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {preview.lines.map((line) => (
              <tr key={`${line.account}:${line.debit}:${line.credit}`}>
                <td>{line.account}</td>
                <td>{line.name}</td>
                <td className="num">{decimalText(line.debit, language)}</td>
                <td className="num">{decimalText(line.credit, language)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** [Close], [Preview] and [Approve posting]; approving needs a current preview. */
export function ApprovalActions({
  previewable,
  approvable,
  onPreview,
  onApprove,
  onClose,
  t,
}: {
  previewable: boolean;
  approvable: boolean;
  onPreview: () => void;
  onApprove: () => void;
  onClose: () => void;
  t: BankText;
}) {
  return (
    <div className="ui-form-actions">
      <button type="button" className="btn btn-secondary" onClick={onClose}>
        {t("bankStatement.match.close")}
      </button>
      <button
        type="button"
        className="btn btn-secondary"
        disabled={!previewable}
        onClick={onPreview}
      >
        {t("bankStatement.posting.preview")}
      </button>
      <button type="button" className="btn btn-primary" disabled={!approvable} onClick={onApprove}>
        {t("bankStatement.posting.approve")}
      </button>
    </div>
  );
}
