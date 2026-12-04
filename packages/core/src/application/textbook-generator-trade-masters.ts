// FAMA-09 (D880): FA-2's trade master records in save order — terms, tax code, the payable and
// receivable profiles, the parties, then the stock product — as `TradeMasterService` commands.
import type { TradeWrite } from "@erp/core/domain";
import { fa2Merchandising as sample } from "@erp/core/textbook";

const map = sample.accountMap;
const tax = sample.taxCode.code;
const window = { from: `${sample.company.year}-01-01`, to: `${sample.company.year}-12-31` };

const profile = (side: "AP" | "AR", control: string, advance: string) => ({
  side,
  controlAccount: control,
  advanceAccount: advance,
  cashAccount: map.银行存款,
  discountAccount: map.主营业务收入,
});
const records: readonly { kind: TradeWrite["kind"]; code: string; data: object }[] = [
  {
    kind: "tradeTerms",
    code: "N30",
    data: {
      dueDays: sample.dueDays,
      discountDays: 0,
      discountPercent: "0",
      allowPartialDiscount: false,
    },
  },
  {
    kind: "taxCode",
    code: tax,
    data: {
      mode: "ordinary",
      deductiblePercent: "100",
      inputAccount: map.应交税费_进项税额,
      outputAccount: map.应交税费_销项税额,
      rates: [{ id: "R1", ...window, ratePercent: sample.taxCode.ratePercent }],
    },
  },
  { kind: "tradeProfile", code: "PAY", data: profile("AP", map.应付账款, map.预付账款) },
  { kind: "tradeProfile", code: "REC", data: profile("AR", map.应收账款, map.预收账款) },
  ...sample.parties.map(({ code, name, side }) => ({
    kind: "tradeParty" as const,
    code,
    data: {
      name,
      role: side === "AP" ? "vendor" : "customer",
      apProfile: side === "AP" ? "PAY" : null,
      arProfile: side === "AR" ? "REC" : null,
      terms: "N30",
      allowedTaxCodes: [tax],
      defaultDimensions: {},
    },
  })),
  {
    kind: "tradeProduct",
    code: sample.product.code,
    data: {
      name: sample.product.name,
      type: "stock",
      expenseAccount: null,
      revenueAccount: map.主营业务收入,
      inventoryAccount: map.库存商品,
      cogsAccount: map.主营业务成本,
      shrinkageAccount: map.主营业务成本,
      overageAccount: map.主营业务收入,
      allowedTaxCodes: [tax],
      defaultDimensions: {},
    },
  },
];

/** The save commands for `company`, each a new active record at revision 0. */
export function fa2Masters(company: string): TradeWrite[] {
  return records.map(
    ({ kind, code, data }) =>
      ({
        company,
        kind,
        code,
        expectedRevision: 0,
        active: true,
        data: { name: code, ...window, ...data },
      }) as TradeWrite,
  );
}
