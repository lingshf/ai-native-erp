// GL-COST-04 (D1078): the general ledger check a process or activity costing preview carries;
// GL-COST-05 (D1087) gives job costing the same two shapes.
// Every amount is a signed display string, debit positive; the check is never fingerprinted,
// confirmed, stored or given to the interpretation.

/** One process costing row: the ledger, the costing figure and ledger − costing. */
export interface GlCheckRow {
  readonly ledger: string;
  readonly costing: string;
  readonly difference: string;
}
/** The work in process account at the period's opening and after this posting. */
export interface ProcessGlCheck {
  readonly account: string;
  readonly opening: GlCheckRow;
  readonly afterPosting: GlCheckRow;
}
/** One distinct cost pool account: its balance before posting, this allocation, what remains. */
export interface ActivityGlCheckPool {
  readonly account: string;
  readonly monthBalance: string;
  readonly allocated: string;
  readonly remaining: string;
}
export interface ActivityGlCheck {
  readonly pools: readonly ActivityGlCheckPool[];
}
/** GL-COST-05 §1: job costing's work in process row pair and its three transfer accounts. */
export interface JobGlCheck {
  readonly workInProcess: ProcessGlCheck;
  /** Raw materials, direct labour and overhead, in that order. */
  readonly transfers: readonly ActivityGlCheckPool[];
}
