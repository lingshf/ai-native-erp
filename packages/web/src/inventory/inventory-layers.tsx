import type { InventoryLayerLineDto } from "@erp/core/contracts/inventory";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Language } from "../ui/index.ts";
import type { InventoryText } from "../ui/inventory-labels.ts";
import { formatMinor } from "../reports-data.ts";
import { formatMicros } from "./inventory-format.ts";
import { Paged } from "./paged.tsx";
import { useInventoryLayers } from "./use-inventory.ts";

type LayerProps = {
  company: CompanyDto;
  language: Language;
  t: InventoryText;
  product: string;
  teaching: boolean;
};

const numberColumns = [
  "inv.layer.original",
  "inv.layer.originalCost",
  "inv.layer.remaining",
  "inv.layer.remainingCost",
] as const;

function LayerRow({
  company,
  language,
  layer,
}: Pick<LayerProps, "company" | "language"> & {
  layer: InventoryLayerLineDto;
}) {
  const money = (value: number) => formatMinor(value, language, company.scale);
  return (
    <tr>
      <td>{layer.receivedOn}</td>
      <td>{layer.inventoryAccount}</td>
      <td className="num">{formatMicros(layer.originalQuantityMicros, language)}</td>
      <td className="num">{money(layer.originalCostMinor)}</td>
      <td className="num">{formatMicros(layer.remainingQuantityMicros, language)}</td>
      <td className="num">{money(layer.remainingCostMinor)}</td>
    </tr>
  );
}

/** Teaching mode: which layer the next issues take from, in FIFO order. */
function FifoOrder({ t, count }: { t: InventoryText; count: number }) {
  return (
    <ol className="inventory-fifo">
      {Array.from({ length: count }, (_, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the position is the item's identity.
        <li key={index}>
          {index === 0
            ? t("inv.layer.first")
            : t("inv.layer.later", { n: index + 1, older: index })}
        </li>
      ))}
    </ol>
  );
}

/** The product's open cost layers now (never as of a day), oldest first, 50 per page. */
export function InventoryLayers({ product, teaching, ...row }: LayerProps) {
  const { company, language, t } = row;
  const { pages, rows } = useInventoryLayers(company.code, product);
  return (
    <section aria-labelledby="inv-layers-title">
      <h4 id="inv-layers-title">{t("inv.layers")}</h4>
      <Paged
        language={language}
        loading={t("master.loading")}
        pages={pages}
        rowCount={rows.length}
        empty={t("inv.layersEmpty")}
      >
        <div className="grid-wrap">
          <table className="grid" aria-labelledby="inv-layers-title">
            <thead>
              <tr>
                <th scope="col">{t("inv.layer.receivedOn")}</th>
                <th scope="col">{t("inv.layer.account")}</th>
                {numberColumns.map((key) => (
                  <th key={key} scope="col" className="num">
                    {t(key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((layer) => (
                <LayerRow key={layer.sequence} {...row} layer={layer} />
              ))}
            </tbody>
          </table>
        </div>
        {teaching && <FifoOrder t={t} count={rows.length} />}
      </Paged>
    </section>
  );
}
