// FA-39 (FAMA-79, D1315): the task book's contrasts a–h, d′, e′, g′ and w1–w3 (n1–n4 are in
// fa39-business-combination.ts), every figure by hand and checked by the integer-cent script
// design/tasks/FAMA-79-evidence/recompute-fama79.py (D841, rule 34). Not under common control a
// row is [SF, GW, BG, NCI] and the cost; under it [SB, D, KR, RE, KA] and the entry's lines.
// Together with the sample they witness all four claim cells.
import type { BusinessCombinationContrast } from "./business-combination-types.ts";
import {
  fa39Common,
  fa39Contrast,
  fa39Credit,
  fa39Debit,
  fa39NonCommon,
} from "./fa39-business-combination.ts";

const MAX = "999999999.99";
const ZERO = "0.00";
const COST = "9000000.00";
const BOOK_SHARE = "6400000.00";
const common = { controlType: "common" } as const;
const rounding = {
  sharePercent: "50.01",
  bookNetAssets: "1234567.89",
  fairNetAssets: "1234567.89",
};
const investment = (amount: string) => fa39Debit("investment", amount);
const cash = (amount: string) => fa39Credit("cash", amount);
const premiumReduced = (amount: string) => fa39Debit("sharePremium", amount);
const retainedReduced = (amount: string) => fa39Debit("retainedEarnings", amount);

export const fa39Contrasts = {
  // a. Under common control: the difference reduces share premium, then retained earnings.
  common: fa39Contrast(
    common,
    fa39Common([BOOK_SHARE, "2600000.00", "500000.00", "2100000.00", ZERO], "exceeds", [
      investment(BOOK_SHARE),
      premiumReduced("500000.00"),
      retainedReduced("2100000.00"),
      cash(COST),
    ]),
  ),
  // b. A cost below the fair share: the shortfall is non-operating income.
  bargain: fa39Contrast(
    { consideration: "7000000" },
    fa39NonCommon(["8000000.00", ZERO, "1000000.00", "2000000.00"], "notExceeds", "7000000.00"),
  ),
  // c. Under common control a price below the book share adds to share premium.
  premiumAdded: fa39Contrast(
    { ...common, consideration: "6000000" },
    fa39Common([BOOK_SHARE, "400000.00", ZERO, ZERO, "400000.00"], "notExceeds", [
      investment(BOOK_SHARE),
      cash("6000000.00"),
      fa39Credit("sharePremium", "400000.00"),
    ]),
  ),
  // d. A cost equal to the fair share does not exceed it.
  equalFairShare: fa39Contrast(
    { consideration: "8000000" },
    fa39NonCommon(["8000000.00", ZERO, ZERO, "2000000.00"], "notExceeds", "8000000.00"),
  ),
  // d′. A price equal to the book share does not exceed it; the entry has two lines.
  equalBookShare: fa39Contrast(
    { ...common, consideration: "6400000" },
    fa39Common([BOOK_SHARE, ZERO, ZERO, ZERO, ZERO], "notExceeds", [
      investment(BOOK_SHARE),
      cash(BOOK_SHARE),
    ]),
  ),
  // e. Enough share premium: nothing reaches retained earnings.
  enoughPremium: fa39Contrast(
    { ...common, sharePremium: "3000000" },
    fa39Common([BOOK_SHARE, "2600000.00", "2600000.00", ZERO, ZERO], "exceeds", [
      investment(BOOK_SHARE),
      premiumReduced("2600000.00"),
      cash(COST),
    ]),
  ),
  // e′. Share premium exactly used up.
  exactPremium: fa39Contrast(
    { ...common, sharePremium: "2600000" },
    fa39Common([BOOK_SHARE, "2600000.00", "2600000.00", ZERO, ZERO], "exceeds", [
      investment(BOOK_SHARE),
      premiumReduced("2600000.00"),
      cash(COST),
    ]),
  ),
  // f. The whole acquiree: no non-controlling interest.
  whole: fa39Contrast(
    { sharePercent: "100" },
    fa39NonCommon(["10000000.00", ZERO, "1000000.00", ZERO], "notExceeds", COST),
  ),
  // g. The fair share rounded half a cent away from zero.
  rounding: fa39Contrast(
    rounding,
    fa39NonCommon(["617407.40", "8382592.60", ZERO, "617160.49"], "exceeds", COST),
  ),
  // g′. As g under common control: the book share rounded the same way.
  roundingCommon: fa39Contrast(
    { ...rounding, ...common },
    fa39Common(["617407.40", "8382592.60", "500000.00", "7882592.60", ZERO], "exceeds", [
      investment("617407.40"),
      premiumReduced("500000.00"),
      retainedReduced("7882592.60"),
      cash(COST),
    ]),
  ),
  // h. No identifiable net assets: the whole cost is goodwill.
  noNetAssets: fa39Contrast(
    { fairNetAssets: "0" },
    fa39NonCommon([ZERO, COST, ZERO, ZERO], "exceeds", COST),
  ),
  // w1. The widest figures not under common control.
  w1: fa39Contrast(
    {
      consideration: MAX,
      sharePercent: "50.01",
      bookNetAssets: MAX,
      fairNetAssets: MAX,
      sharePremium: MAX,
    },
    fa39NonCommon(["500099999.99", "499900000.00", ZERO, "499900000.00"], "exceeds", MAX),
  ),
  // w2. The widest figures under common control: an investment of zero, all to retained earnings.
  w2: fa39Contrast(
    {
      ...common,
      consideration: MAX,
      sharePercent: "50.01",
      bookNetAssets: "0",
      fairNetAssets: MAX,
      sharePremium: "0",
    },
    fa39Common([ZERO, MAX, ZERO, MAX, ZERO], "exceeds", [
      investment(ZERO),
      retainedReduced(MAX),
      cash(MAX),
    ]),
  ),
  // w3. The smallest combination: one cent for the whole of nothing.
  w3: fa39Contrast(
    {
      consideration: "0.01",
      sharePercent: "100",
      bookNetAssets: "0",
      fairNetAssets: "0",
      sharePremium: "0",
    },
    fa39NonCommon([ZERO, "0.01", ZERO, ZERO], "exceeds", "0.01"),
  ),
} as const satisfies Record<string, BusinessCombinationContrast>;
