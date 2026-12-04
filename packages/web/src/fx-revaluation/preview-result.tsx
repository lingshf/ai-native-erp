import { useEffect, useRef } from "react";
import type { FxRevaluationText } from "../ui/fx-revaluation-labels.ts";
import { LineTable, type Money } from "./line-table.tsx";
import type { Preview, Scope } from "./revaluation-api.ts";

/** One page of a preview; `offset` counts the objects on the pages before it. */
export type PreviewPage = { preview: Preview; offset: number };
type Props = {
  t: FxRevaluationText;
  company: string;
  money: Money;
  scope: Scope;
  busy: boolean;
  onNext: (cursor: string) => void;
};

/** The preview of one scope and day: 100 objects a page, [Next page], the count and the totals. */
export function PreviewResult({
  t,
  company,
  money,
  scope,
  busy,
  onNext,
  page,
}: Props & { page: PreviewPage }) {
  const { preview, offset } = page;
  const title = useRef<HTMLHeadingElement>(null);
  // x3: after [Next page] the focus stays on the table's title, not on the vanished button.
  useEffect(() => {
    if (offset > 0) title.current?.focus();
  }, [offset]);
  if (preview.empty) return <p>{t("fx.preview.none", { scope: t(`fx.scope.${scope}`) })}</p>;
  const { gainMinor, lossMinor } = preview.summary;
  const { nextCursor } = preview;
  const range = { first: offset + 1, last: offset + preview.objects.length };
  return (
    <>
      <h3 id="fxr-preview-page" ref={title} tabIndex={-1}>
        {t("fx.preview.range", { ...range, objectCount: preview.objectCount })}
      </h3>
      <LineTable
        t={t}
        company={company}
        money={money}
        lines={preview.objects}
        caption={t("fx.preview")}
      />
      {nextCursor && (
        <button
          type="button"
          className="btn btn-secondary"
          disabled={busy}
          onClick={() => onNext(nextCursor)}
        >
          {t("fx.preview.next")}
        </button>
      )}
      <p>{t("fx.preview.count", { objectCount: preview.objectCount })}</p>
      <p>
        {t("fx.preview.gain", { amount: money.amount(gainMinor) })}
        {" · "}
        {t("fx.preview.loss", { amount: money.amount(lossMinor) })}
      </p>
    </>
  );
}
