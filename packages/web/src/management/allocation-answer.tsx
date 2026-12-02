import { useNavigate } from "react-router-dom";
import type { AllocationRequestDto } from "@erp/core/contracts/management-segments";
import { offerAiHandoff } from "../ai-handoff.ts";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Language } from "../ui/labels.ts";
import { decimalText } from "./page-text.ts";
import { failureText, type SegmentsText } from "./segments-labels.ts";
import type { useAllocation } from "./use-segments.ts";

/** The code the user chose at a request path such as `source` or `targets.1.value`. */
export function requestField(request: AllocationRequestDto, path: string): string {
  const [head, index] = path.split(".");
  if (head === "targets" && index !== undefined) return request.targets[Number(index)]?.value ?? "";
  if (head === "account" || head === "source" || head === "dimension") return request[head];
  return "";
}

/**
 * FAMA-06 (D862): the candidate for the request it answered, or why there is none. “Fill into a
 * journal” hands the unsaved draft to the journals page, which saves only when the user does.
 */
export function AllocationAnswer({
  allocation,
  company,
  language,
  t,
}: {
  allocation: ReturnType<typeof useAllocation>;
  company: string;
  language: Language;
  t: SegmentsText;
}) {
  const navigate = useNavigate();
  const asked = allocation.variables;
  const draft = allocation.data;
  if (allocation.isError && asked)
    return (
      <MessageBar tone="danger" role="alert">
        {failureText(allocation.error, t, (path) => requestField(asked, path))}
      </MessageBar>
    );
  if (!asked || !draft) return null;
  const amount = (value: string) => (Number(value) === 0 ? "" : decimalText(value, language));
  const caption = t("seg.candidate", { source: asked.source, month: asked.month });
  function fill() {
    if (!draft) return;
    offerAiHandoff({ company, page: "journals", draft });
    navigate(`/journals?company=${encodeURIComponent(company)}`);
  }
  return (
    <div className="segments-candidate" role="status">
      <div className="grid-wrap">
        <table className="grid" aria-label={caption}>
          <caption>{caption}</caption>
          <thead>
            <tr>
              <th scope="col">{t("seg.lineAccount")}</th>
              <th scope="col">{t("seg.lineValue")}</th>
              <th scope="col" className="num">
                {t("seg.debit")}
              </th>
              <th scope="col" className="num">
                {t("seg.credit")}
              </th>
            </tr>
          </thead>
          <tbody>
            {draft.lines.map((line, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: the candidate's lines never reorder
              <tr key={index}>
                <td>{line.account}</td>
                <td>{line.dimensions[asked.dimension] ?? ""}</td>
                <td className="num">{amount(line.debit)}</td>
                <td className="num">{amount(line.credit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="ui-hint">
        {draft.date} · {draft.memo}
      </p>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-primary" onClick={fill}>
          {t("seg.fill")}
        </button>
      </div>
    </div>
  );
}
