// FAMA (D840, D841): teaching sample data. Pure data with hand-calculated expectations;
// nothing here is computed by the system under test.

/** Every sample is our own data, written in the style of textbook examples (D840). */
export type TextbookSourceKind = "自编，仿教材例题风格";

export type TextbookId =
  | "openstax-fa"
  | "chuji-shiwu"
  | "cpa-kuaiji"
  | "openstax-ma"
  | "renda-guanli"
  | "cpa-caiwu-chengben";

export interface Textbook {
  readonly id: TextbookId;
  readonly title: string;
  readonly edition: string;
  readonly area: "financial" | "managerial";
}

/** Book and chapter names only; no text or exercise from the book is copied. */
export interface TextbookReference {
  readonly book: TextbookId;
  readonly chapters: readonly string[];
}

/** An account the sample adds to the default chart before posting. */
export interface TextbookAccount {
  readonly code: string;
  readonly name: string;
  readonly category: "ASSET" | "LIABILITY" | "EQUITY" | "REVENUE" | "EXPENSE";
  readonly reportGroup: string;
  readonly normalSide: "DEBIT" | "CREDIT";
  readonly contraOf: string | null;
}

/** Amounts are decimal strings in the company currency (yuan, two decimals). */
export interface TextbookLine {
  readonly account: string;
  readonly debit: string;
  readonly credit: string;
}

export interface TextbookJournalStep {
  readonly id: string;
  readonly kind: "normal" | "adjusting";
  readonly date: string;
  readonly description: string;
  readonly lines: readonly TextbookLine[];
}

/** One trial-balance stage: totals of each side and each account's normal-side balance. */
export interface TextbookTrial {
  readonly debit: string;
  readonly credit: string;
  readonly balances: Readonly<Record<string, string>>;
}

export interface TextbookStatements {
  readonly revenue: string;
  readonly expense: string;
  readonly profit: string;
  readonly assets: string;
  readonly liabilities: string;
  readonly capitalAndRetained: string;
  readonly currentEarnings: string;
  readonly equity: string;
  /** Contra-account presentation: gross, accumulated contra and net carrying amount. */
  readonly contra: readonly { account: string; gross: string; contra: string; net: string }[];
}

export interface TextbookCashFlowClass {
  readonly inflow: string;
  readonly outflow: string;
  readonly net: string;
}
/** FAMA-04 (D843): the direct-method statement; every class is checked, not just the cash net. */
export interface TextbookCashFlow {
  readonly operating: TextbookCashFlowClass;
  readonly investing: TextbookCashFlowClass;
  readonly financing: TextbookCashFlowClass;
  readonly change: string;
  readonly unclassified: number;
}

/** The scripted sentence the demo AI adapter turns into one sample step (D848). */
export interface TextbookAiTouchpoint {
  readonly step: string;
  readonly prompt: string;
}

export interface TextbookCompany {
  readonly name: string;
  readonly currency: string;
  readonly scale: number;
  readonly year: number;
  readonly closeMode: "monthly-teaching" | "annual";
  readonly month: string;
}

export interface JournalCycleScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  readonly company: TextbookCompany;
  /** Sample term → account code, listing default-chart and added accounts alike. */
  readonly accountMap: Readonly<Record<string, string>>;
  readonly accounts: readonly TextbookAccount[];
  readonly steps: readonly TextbookJournalStep[];
  readonly aiTouchpoint: TextbookAiTouchpoint;
  readonly expected: {
    readonly unadjusted: TextbookTrial;
    readonly adjusted: TextbookTrial;
    readonly postClosing: TextbookTrial;
    readonly statements: TextbookStatements;
    /** Samples written before FAMA-04 may omit it. */
    readonly cashFlow?: TextbookCashFlow;
  };
}

/** A management accounting sample computed from inputs alone (FAMA-03); decimal strings. */
export interface CvpScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  readonly inputs: {
    readonly price: string;
    readonly unitVariableCost: string;
    readonly fixedCost: string;
    readonly targetProfit: string;
    readonly actualVolume: string;
  };
  /** Two decimals; ratios in percent, coefficients after a +10% change of one factor. */
  readonly expected: {
    readonly unitContribution: string;
    readonly contributionRatio: string;
    readonly breakEvenVolume: string;
    readonly breakEvenSales: string;
    readonly targetVolume: string;
    readonly targetSales: string;
    readonly actualSales: string;
    readonly actualContribution: string;
    readonly actualProfit: string;
    readonly marginOfSafety: {
      readonly volume: string;
      readonly sales: string;
      readonly ratio: string;
    };
    readonly operatingLeverage: string;
    readonly sensitivity: readonly {
      readonly factor: "price" | "unitVariableCost" | "fixedCost" | "actualVolume";
      readonly profit: string;
      readonly coefficient: string;
    }[];
  };
}

export type * from "./trade-types.ts";
export type * from "./segment-types.ts";

/** FAMA-09 (D880): one hand-calculated number the ✦ explanation quotes; a decimal string. */
export interface TextbookFigure {
  readonly key: string;
  readonly value: string;
}
