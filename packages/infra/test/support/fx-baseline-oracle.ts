// FX-04 acceptance 2: the reconciliation and ageing of the §13.6 ledger (fx-fixture.ts) as the
// pre-FX-04 reporting code on main b64cb59 returns them, so the upgrade checks have an oracle that
// does not run the new report code. Random ids and document numbers are normalised away.
// By hand: AP 2100 = −(invoice 21800 − credit 2180) = −19620; AR 1300 = invoice 21800 − receipt
// 5000 − applied advance 2000 = 14800; the 2000 advance on 2300 is fully applied, so 0.
// FX-13a (D828): every item is in the accounting currency, so its accounting balance is its gross.
import { expect } from "vitest";
import type { reportingOutputs } from "./fx-fixture.ts";

type Outputs = Awaited<ReturnType<typeof reportingOutputs>>;

const settled = { openingGlMinor: 0, otherSourceMinor: 0, tradeDifferenceMinor: 0 };
const reconciled = (account: string, balance: number) => ({
  account,
  subledgerMinor: balance,
  glMinor: balance,
  tradeGlMinor: balance,
  ...settled,
  differenceMinor: 0,
});
const july = { accountingDate: "2026-07-01", documentDate: "2026-07-01", currency: "CNY" };
// Item order follows the random item ids, so both sides are compared in side/kind order.
const bySideAndKind = (a: { side: string; kind: string }, b: { side: string; kind: string }) =>
  `${a.side}:${a.kind}`.localeCompare(`${b.side}:${b.kind}`);
const overdue = { dueDate: "2026-07-31", overdueDays: 15, ageingBucket: "overdue1_30" };

export const fxBaselineOracle = {
  reconciliation: [
    reconciled("1250", 0),
    reconciled("1300", 14800),
    reconciled("2100", -19620),
    reconciled("2300", 0),
  ],
  ageing: {
    items: [
      {
        kind: "invoice",
        side: "AR",
        party: "C1",
        ...july,
        ...overdue,
        version: 3,
        controlAccount: "1300",
        remainingNetMinor: 13578,
        remainingTaxMinor: 1222,
        remainingGrossMinor: 14800,
        remainingAccGrossMinor: 14800,
        externalNo: "INV-<no>",
        sourceReference: "TRADE-AR-INV:<id>",
      },
      {
        kind: "invoice",
        side: "AP",
        party: "V1",
        ...july,
        ...overdue,
        version: 2,
        controlAccount: "2100",
        remainingNetMinor: 20000,
        remainingTaxMinor: 1800,
        remainingGrossMinor: 21800,
        remainingAccGrossMinor: 21800,
        externalNo: "INV-<no>",
        sourceReference: "TRADE-AP-INV:<id>",
      },
      {
        kind: "credit",
        side: "AP",
        party: "V1",
        ...july,
        dueDate: null,
        overdueDays: null,
        ageingBucket: null,
        version: 1,
        controlAccount: "2100",
        remainingNetMinor: 2000,
        remainingTaxMinor: 180,
        remainingGrossMinor: 2180,
        remainingAccGrossMinor: 2180,
        externalNo: "<id>",
        sourceReference: "TRADE-CREDIT:<id>",
      },
    ].sort(bySideAndKind),
    nextCursor: null,
    totals: [
      {
        currency: "CNY",
        invoiceGrossMinor: 36600,
        notDue: 0,
        overdue1_30: 36600,
        overdue31_60: 0,
        overdue61_90: 0,
        overdue91Plus: 0,
        creditGrossMinor: 2180,
        advanceGrossMinor: 0,
        accGrossMinor: 38780,
      },
    ],
  },
};

/** `outputs` with each item's own id (document, journal) replaced by `<id>`, field order ignored. */
export function normalisedOutputs({ reconciliation, ageing }: Outputs) {
  const items = ageing.items.map(({ documentId, journalId, currentVersion, ...item }) => {
    expect(journalId).toBe(documentId);
    expect(currentVersion).toBe(item.version);
    const ownId = (text: string) => text.replace(documentId, "<id>");
    return {
      ...item,
      externalNo: ownId(item.externalNo).replace(/^INV-[0-9a-f]{8}$/u, "INV-<no>"),
      sourceReference: ownId(item.sourceReference),
    };
  });
  return { reconciliation, ageing: { ...ageing, items: items.sort(bySideAndKind) } };
}
