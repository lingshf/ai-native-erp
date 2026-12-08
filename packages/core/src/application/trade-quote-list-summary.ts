/**
 * AI-20 (D1032): one currency group of the quote list, in minor units. The three status counts add
 * up to `quoteCount` and their gross amounts to `grossMinor`. Amounts are exact bigints end to end
 * (a sum may pass 2^53); only counts are numbers.
 */
export interface TradeQuoteListSummaryRow {
  readonly currency: string;
  readonly quoteCount: number;
  readonly aiFilledCount: number;
  readonly lineCount: number;
  readonly netMinor: bigint;
  readonly taxMinor: bigint;
  readonly grossMinor: bigint;
  readonly openCount: number;
  readonly expiredCount: number;
  readonly convertedCount: number;
  readonly openGrossMinor: bigint;
  readonly expiredGrossMinor: bigint;
  readonly convertedGrossMinor: bigint;
}
