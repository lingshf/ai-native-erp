import type { InventoryMovementLineDto } from "@erp/core/contracts/inventory";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Language } from "../ui/index.ts";
import type { InventoryText } from "../ui/inventory-labels.ts";
import { formatMinor } from "../reports-data.ts";
import { countHref } from "./counts/count-link.ts";
import { formatMicros } from "./inventory-format.ts";
import { Paged } from "./paged.tsx";
import { useInventoryMovements } from "./use-inventory.ts";

type MovementProps = {
  company: CompanyDto;
  language: Language;
  t: InventoryText;
  product: string;
  asOf: string;
};

const invoiceHref = (company: string, documentId: string) =>
  `#/trade-invoices?${new URLSearchParams({ company, invoice: documentId })}`;

function MovementRow({
  company,
  language,
  t,
  line,
}: Omit<MovementProps, "product" | "asOf"> & { line: InventoryMovementLineDto }) {
  const money = (value: number) => formatMinor(value, language, company.scale);
  return (
    <tr>
      <td>{line.accountingDate}</td>
      <td>{t(`inv.kind.${line.kind}`)}</td>
      <td>
        {line.documentId === null ? (
          line.countId && <a href={countHref(company.code, line.countId)}>{line.countNumber}</a>
        ) : (
          <a href={invoiceHref(company.code, line.documentId)}>
            {line.side} · {line.externalNo}
          </a>
        )}
      </td>
      <td className="num">{formatMicros(line.quantityMicros, language)}</td>
      <td className="num">{money(line.costMinor)}</td>
      <td className="num">{formatMicros(line.balanceQuantityMicros, language)}</td>
      <td className="num">{money(line.balanceValueMinor)}</td>
    </tr>
  );
}

const numberColumns = [
  "inv.quantityChange",
  "inv.costChange",
  "inv.balanceQuantity",
  "inv.balanceValue",
] as const;

/** The product's signed movements in posting order with the running balance, 50 per page. */
export function InventoryMovements({ product, asOf, ...row }: MovementProps) {
  const { company, language, t } = row;
  const { pages, rows } = useInventoryMovements(company.code, product, asOf);
  return (
    <section aria-labelledby="inv-movements-title">
      <h4 id="inv-movements-title">{t("inv.movements")}</h4>
      <Paged
        language={language}
        loading={t("master.loading")}
        pages={pages}
        rowCount={rows.length}
        empty={t("inv.movementsEmpty")}
      >
        <div className="grid-wrap">
          <table className="grid" aria-labelledby="inv-movements-title">
            <thead>
              <tr>
                <th scope="col">{t("inv.date")}</th>
                <th scope="col">{t("inv.kind")}</th>
                <th scope="col">{t("inv.source")}</th>
                {numberColumns.map((key) => (
                  <th key={key} scope="col" className="num">
                    {t(key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((line) => (
                <MovementRow key={line.sequence} {...row} line={line} />
              ))}
            </tbody>
          </table>
        </div>
      </Paged>
    </section>
  );
}
