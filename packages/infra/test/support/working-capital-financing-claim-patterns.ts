// FAMA-91 (D1341): MA-42's claim words in both languages, shared by the demo answer and HTTP tests.
// An answer or the Copilot instruction says exactly its own claim values' words. The English
// strategy words end with a full stop because the teaching paragraph names all three strategies.
import type { WorkingCapitalFinancingClaims } from "@erp/core/application";

/** Each claim value's words, Chinese or English. */
export const claimWords = {
  matching: /属于配合型|a matching strategy\./u,
  conservative: /属于保守型|a conservative strategy\./u,
  aggressive: /属于激进型|an aggressive strategy\./u,
  some: /靠临时性负债支持。|beyond long-term sources\./u,
  none: /不需要临时性负债|no temporary debt is needed/u,
};

/** The method sentence: long-term sources and both ratios. */
export const methodPattern =
  /长期资金来源 [\d,]+\.\d\d；低谷易变现率 \d+\.\d\d，高峰易变现率 \d+\.\d\d。|Long-term sources [\d,]+\.\d\d; the long-term funding ratio is \d+\.\d\d at the trough and \d+\.\d\d at the peak\./u;

/** The words `claims` allows and the words it does not. */
export function claimExpectations({ strategy, peakBorrowing }: WorkingCapitalFinancingClaims) {
  const own = (value: string) => value === strategy || value === peakBorrowing;
  const entries = Object.entries(claimWords);
  return {
    said: entries.filter(([value]) => own(value)).map(([, pattern]) => pattern),
    unsaid: entries.filter(([value]) => !own(value)).map(([, pattern]) => pattern),
  };
}
