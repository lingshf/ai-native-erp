import {
  type InventoryWriteDownAdjustment,
  type InventoryWriteDownFigures,
  type InventoryWriteDownItemShown,
  inventoryWriteDownClaims,
  inventoryWriteDownJournal,
} from "@erp/core/contracts/inventory-write-down";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { InventoryWriteDownText } from "./inventory-write-down-labels.ts";

type Shown = { result: InventoryWriteDownFigures; language: Language; t: InventoryWriteDownText };

const directionIcon = { provision: "▲", reversal: "▼", none: "—" } as const;

/** The direction as a word with an icon beside it — never colour alone — then the amount. */
function Direction({
  adjustment,
  language,
  t,
}: { adjustment: InventoryWriteDownAdjustment } & Omit<Shown, "result">) {
  const { direction, amount } = adjustment;
  return (
    <span className={`write-down-direction write-down-${direction}`}>
      <span aria-hidden="true">{directionIcon[direction]} </span>
      {direction === "none"
        ? t("writeDown.none")
        : `${t(`writeDown.${direction}`)} ${decimalText(amount, language)}`}
    </span>
  );
}

const amountColumns = [
  "cost",
  "netRealizableValue",
  "requiredAllowance",
  "existingAllowance",
] as const satisfies readonly (keyof InventoryWriteDownItemShown)[];

/** One item's figures; a negative net realizable value says the write-down stops at cost. */
function ItemResultRow({
  item,
  language,
  t,
}: { item: InventoryWriteDownItemShown } & Omit<Shown, "result">) {
  return (
    <tr>
      <th scope="row">{item.label}</th>
      {amountColumns.map((column) => (
        <td key={column} className="num">
          {decimalText(item[column], language)}
          {column === "netRealizableValue" && item.nrvBelowZero && (
            <span className="write-down-note write-down-cell-note">
              {t("writeDown.nrvBelowZero")}
            </span>
          )}
        </td>
      ))}
      <td className="num">
        <Direction adjustment={item.adjustment} language={language} t={t} />
      </td>
      <td className="num">{decimalText(item.carryingAmount, language)}</td>
    </tr>
  );
}

/** Block ①: each item compared on its own; it scrolls in its own frame with the name held. */
function ItemResultTable({ result, language, t }: Shown) {
  const headings = [...amountColumns, "adjustment", "carryingAmount"] as const;
  return (
    <div className="card grid-wrap scroll-hint inventory-write-down-items">
      <table className="grid write-down-table">
        <caption>{t("writeDown.itemTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("writeDown.label")}</th>
            {headings.map((heading) => (
              <th key={heading} scope="col" className="num">
                {t(`writeDown.${heading}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {result.items.map((item, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a row is its position in the inputs.
            <ItemResultRow key={index} item={item} language={language} t={t} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Block ②: the totals and the net adjustment of this period, read out when it changes. */
function Totals({ result, language, t }: Shown) {
  const { totals } = result;
  const amount = (value: string) => decimalText(value, language);
  return (
    <div className="card write-down-totals" role="status">
      <span>
        {t("writeDown.totals")} · {t("writeDown.adjustment")}
      </span>
      <strong className="write-down-figure">
        <Direction adjustment={totals.adjustment} language={language} t={t} />
      </strong>
      <span className="write-down-note">
        {t("writeDown.required", {
          required: amount(totals.requiredAllowance),
          existing: amount(totals.existingAllowance),
        })}
      </span>
      <span className="write-down-note">
        {t("writeDown.carryingAmount")} {amount(totals.carryingAmount)}
      </span>
    </div>
  );
}

/** Block ③: the comparison in total, shown only to contrast with the item-by-item rule. */
function AggregateContrast({ result, language, t }: Shown) {
  return (
    <section className="card write-down-stack" aria-labelledby="write-down-aggregate">
      <h4 id="write-down-aggregate">{t("writeDown.aggregate")}</h4>
      <p>
        {t("writeDown.aggregateLine", {
          shortfall: decimalText(result.aggregateShortfall, language),
          required: decimalText(result.totals.requiredAllowance, language),
        })}
      </p>
      <p className="write-down-note">{t("writeDown.aggregateNote")}</p>
    </section>
  );
}

/** Block ④: a debit and a credit line for each item that changes; it is never posted. */
function JournalPreview({ result, language, t }: Shown) {
  const lines = inventoryWriteDownJournal(result.items);
  return (
    <section
      className="card write-down-stack write-down-journal"
      aria-labelledby="write-down-journal"
    >
      <h4 id="write-down-journal">{t("writeDown.journal")}</h4>
      {inventoryWriteDownClaims(result).noItemAdjusted && <p>{t("writeDown.journalNone")}</p>}
      {lines.map((line, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the lines follow the items' order.
        <dl key={index} aria-label={line.label}>
          <dt>{t("writeDown.debit", { account: t(`writeDown.account.${line.debit}`) })}</dt>
          <dd className="num">{decimalText(line.amount, language)}</dd>
          <dt className="write-down-credit">
            {t("writeDown.credit", { account: t(`writeDown.account.${line.credit}`) })}
          </dt>
          <dd className="num">{decimalText(line.amount, language)}</dd>
        </dl>
      ))}
      <p className="write-down-note">{t("writeDown.previewOnly")}</p>
      <p className="write-down-note">{t("writeDown.usGaap")}</p>
    </section>
  );
}

/** FAMA-22 (D979): the four result blocks; teaching mode adds why. */
export function InventoryWriteDownResult({ teaching, ...shown }: Shown & { teaching: boolean }) {
  const { t } = shown;
  return (
    <>
      <ItemResultTable {...shown} />
      <Totals {...shown} />
      <AggregateContrast {...shown} />
      <JournalPreview {...shown} />
      {teaching && (
        <section className="card write-down-stack" aria-labelledby="write-down-principles">
          <h4 id="write-down-principles">{t("writeDown.principlesTitle")}</h4>
          <p>{t("writeDown.principlesNrv")}</p>
          <p>{t("writeDown.principlesItem")}</p>
          <p>{t("writeDown.principlesReversal")}</p>
        </section>
      )}
    </>
  );
}
