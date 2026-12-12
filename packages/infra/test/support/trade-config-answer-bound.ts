import type { tradeConfigWords } from "../../src/demo-ai-trade-config-words.ts";

type Words = (typeof tradeConfigWords)[keyof typeof tradeConfigWords];

// AI-31 (D990) AC5: a conservative bound on every `tradeConfig` demo answer, slot by slot. Each
// slot takes its schema-widest value (contracts/trade-master.ts) on its own, whether or not the
// slots can all be widest at once, and every optional sentence is there; so no row's answer can be
// longer. The widest samples in demo-answer-cases-trade-config.ts come close to it.
const code = "C".repeat(60);
const name = "账".repeat(160);
const account = "9999";
const percent = "999.999999";
const days = 3650;
/** A list names items while they fit 40 characters, then counts the rest. */
const LIST_WIDTH = 40;

const longest = (values: readonly string[]) =>
  values.reduce((widest, value) => (value.length > widest.length ? value : widest));

/** Every day of a leap year: the year is always four digits, so its value does not matter. */
const daysOfYear = Array.from({ length: 366 }, (_, i) =>
  new Date(Date.UTC(2000, 0, 1 + i)).toISOString().slice(0, 10),
);

/** Lengths in characters: the sentences every row has, each kind's own, and the teaching. */
export function answerBound(w: Words) {
  const day = longest(daysOfYear.map(w.day));
  const list = (rest: number) => "C".repeat(LIST_WIDTH) + w.more(rest);
  const lists = w.taxCodes(100, list(99)) + w.dimensions(32, list(31)) + w.productWins;
  const productAccounts = Object.values(w.account).map((label) => `${label} ${account}`);
  const rule = {
    tradeParty:
      w.party(code, name, longest(Object.values(w.role))) +
      w.profile.AP(code) +
      w.profile.AR(code) +
      w.terms(code) +
      lists,
    tradeProduct:
      w.product(code, name, longest(Object.values(w.type))) +
      w.accounts(productAccounts.join(w.list)) +
      lists,
    tradeProfile:
      w.profileRow(code, name, longest(Object.values(w.side))) +
      w.profileAccounts(account, account, account, account),
    // The offer is longer than "no discount", so the bound takes it with the longer rule after it.
    tradeTerms:
      w.termsRow(code, name) +
      w.due(days) +
      w.discount.offer(days, percent) +
      longest([w.discount.partial, w.discount.wholeOnly]),
    taxCode:
      w.taxRow(code, name, longest(Object.values(w.mode))) +
      w.rates(100, list(99)) +
      w.allZero +
      w.taxAccounts(account, account) +
      longest([w.deductible.partial(percent), w.deductible.full()]),
  };
  return {
    shared: (w.intro + w.range(day, day) + w.inactive).length,
    rule: Object.fromEntries(Object.entries(rule).map(([kind, text]) => [kind, text.length])),
    principles: `\n\n${longest(Object.values(w.principles))}`.length,
  };
}
