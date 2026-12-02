// FAMA-05 (D859): the merchandising sample's shape; re-exported from `types.ts`.
import type {
  TextbookAccount,
  TextbookAiTouchpoint,
  TextbookCompany,
  TextbookJournalStep,
  TextbookReference,
  TextbookSourceKind,
  TextbookTrial,
} from "./types.ts";

/** An account the trade sample adds, possibly a module control account. */
export interface TextbookTradeAccount extends TextbookAccount {
  readonly controlModule: "AR" | "AP" | "TAX" | "INVENTORY" | null;
}

export interface TextbookTradeParty {
  readonly code: string;
  readonly name: string;
  readonly side: "AP" | "AR";
}

export interface TextbookStockProduct {
  readonly code: string;
  readonly name: string;
  readonly unitCost: string;
}

/** The single ordinary VAT code; the products' default (first allowed) tax code. */
export interface TextbookTaxCode {
  readonly code: string;
  readonly ratePercent: string;
}

export interface TextbookInvoiceStep {
  readonly id: string;
  readonly kind: "invoice";
  readonly date: string;
  readonly side: "AP" | "AR";
  readonly party: string;
  readonly quantity: string;
  readonly unitPrice: string;
  readonly net: string;
  readonly tax: string;
  readonly gross: string;
  readonly dueDate: string;
}

/** A sales return of `quantity` from invoice step `invoice`, back into stock. */
export interface TextbookReturnStep {
  readonly id: string;
  readonly kind: "return";
  readonly date: string;
  readonly invoice: string;
  readonly quantity: string;
  readonly net: string;
  readonly tax: string;
  readonly gross: string;
}

/** Applies the open credit of step `source` to the open invoice of step `target`. */
export interface TextbookApplyStep {
  readonly id: string;
  readonly kind: "apply";
  readonly date: string;
  readonly source: string;
  readonly target: string;
  readonly gross: string;
  readonly targetRemaining: string;
}

/** A payment (AP) or receipt (AR) settling `gross` of invoice step `invoice`. */
export interface TextbookSettlementStep {
  readonly id: string;
  readonly kind: "settlement";
  readonly date: string;
  readonly side: "AP" | "AR";
  readonly invoice: string;
  readonly gross: string;
  readonly remaining: string;
}

export type TextbookTradeStep =
  | TextbookInvoiceStep
  | TextbookReturnStep
  | TextbookApplyStep
  | TextbookSettlementStep;

export interface TextbookAgeing {
  readonly month: string;
  readonly asOf: string;
  readonly bucket: "notDue" | "overdue1_30";
  readonly overdueDays: number;
}

/** A merchandising month (FAMA-05): an opening journal, then trade documents in date order. */
export interface TradeCycleScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  readonly company: TextbookCompany;
  readonly accountMap: Readonly<Record<string, string>>;
  readonly accounts: readonly TextbookTradeAccount[];
  readonly taxCode: TextbookTaxCode;
  readonly dueDays: number;
  readonly parties: readonly TextbookTradeParty[];
  readonly product: TextbookStockProduct;
  readonly opening: TextbookJournalStep;
  readonly steps: readonly TextbookTradeStep[];
  readonly aiTouchpoint: TextbookAiTouchpoint;
  readonly expected: {
    readonly netSales: string;
    readonly costOfSales: string;
    readonly grossProfit: string;
    readonly netProfit: string;
    readonly inventory: { readonly quantity: string; readonly value: string };
    readonly vat: { readonly input: string; readonly output: string; readonly payable: string };
    readonly bank: string;
    readonly openItems: {
      readonly AP: readonly string[];
      readonly AR: readonly { readonly invoice: string; readonly remaining: string }[];
    };
    readonly controlBalances: Readonly<Record<string, string>>;
    readonly ageing: readonly TextbookAgeing[];
    readonly adjusted: TextbookTrial;
    /** §4 lists both; the system presents input and output VAT separately (gross). */
    readonly balanceSheet: {
      readonly presentation: "gross" | "net";
      readonly assets: string;
      readonly liabilities: string;
      readonly equity: string;
    };
  };
}
