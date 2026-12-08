import { DimensionService, TradeMasterService } from "@erp/core/application";
import type { TradeInvoiceCommand, TradeWrite } from "@erp/core/domain";
import { tradeCompany } from "./ai-interpret-trade.ts";
import { configWindow, invoice, line } from "./trade-ledger.ts";

// AI-21 (D1038): a customer, product, tax code, dimension, order number, invoice number and
// exception reason under unique markers, so a test can assert that none of them reaches the
// adapter, and the builders of marker invoices.
export const invoiceMarkers = {
  party: "CUSTI21ZX",
  partyName: "晴川实验学校发票隐私标记I21ZX长名称",
  product: "PRODI21ZX",
  productName: "发票标记咨询服务I21ZX",
  taxCode: "VTXI21ZX",
  rateId: "RTI21ZX",
  dimension: "DIMI21ZX",
  dimensionValue: "DVI21ZX",
  order: "SOI21ZX",
  exceptionReason: "单价例外原因I21ZX",
  externalInvoice: "INVI21ZX",
};
const window = { active: true, expectedRevision: 0, company: tradeCompany };
const markerMasters: TradeWrite[] = [
  {
    ...window,
    kind: "taxCode",
    code: invoiceMarkers.taxCode,
    data: {
      ...configWindow,
      mode: "ordinary",
      deductiblePercent: "100",
      inputAccount: "1400",
      outputAccount: "2200",
      rates: [
        { id: invoiceMarkers.rateId, from: "2026-01-01", to: "2026-12-31", ratePercent: "13" },
      ],
    },
  },
  {
    ...window,
    kind: "tradeParty",
    code: invoiceMarkers.party,
    data: {
      ...configWindow,
      name: invoiceMarkers.partyName,
      role: "customer",
      apProfile: null,
      arProfile: "REC",
      terms: "N30",
      allowedTaxCodes: [invoiceMarkers.taxCode],
      defaultDimensions: {},
    },
  },
  {
    ...window,
    kind: "tradeProduct",
    code: invoiceMarkers.product,
    data: {
      ...configWindow,
      name: invoiceMarkers.productName,
      type: "service",
      expenseAccount: null,
      revenueAccount: "4000",
      allowedTaxCodes: [invoiceMarkers.taxCode],
      defaultDimensions: {},
    },
  },
];

/** Saves the marker tax code, customer, product, dimension and value into `store`. */
export async function saveMarkerMasters(
  store: ConstructorParameters<typeof TradeMasterService>[0],
) {
  const trade = new TradeMasterService(store);
  for (const command of markerMasters) await trade.save(command);
  const dimensions = new DimensionService(store);
  const range = { revision: 0, active: true, from: "2026-01-01", to: "2026-12-31" };
  const { dimension, dimensionValue } = invoiceMarkers;
  await dimensions.save(tradeCompany, {
    ...range,
    kind: "dimension",
    code: dimension,
    name: dimension,
  });
  await dimensions.save(tradeCompany, {
    ...range,
    kind: "value",
    dimension,
    code: dimensionValue,
    name: dimensionValue,
  });
}

/** A marker-product line `lineNo` of `quantity` × `unitPrice` at the marker tax code. */
export const markerLine = (lineNo: number, quantity: string, unitPrice = "100.00") =>
  line({
    lineId: `LI21ZX${lineNo}`,
    product: invoiceMarkers.product,
    taxCode: invoiceMarkers.taxCode,
    quantity,
    unitPrice,
  });

/** An AR invoice for the marker customer dated `date` (N30: due 30 days later). */
export const markerInvoice = (
  date: string,
  lines = [markerLine(1, "3"), markerLine(2, "2", "50.00")],
  changes: Partial<TradeInvoiceCommand> = {},
) =>
  invoice({
    company: tradeCompany,
    side: "AR",
    party: invoiceMarkers.party,
    accountingDate: date,
    documentDate: date,
    taxDate: date,
    lines,
    ...changes,
  });
