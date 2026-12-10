import type { DimensionConfigContext } from "@erp/core/application";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// AI-29 (D1121 ④, D990): `dimensionConfig` demo contexts — one row of each kind, the
// counterexamples of the §4 claim list, and the widest context the reader can build: a structure
// whose every list holds the longest codes, 20 of 45 combinations and conditional rules sent.
type Of<K extends DimensionConfigContext["configKind"]> = Extract<
  DimensionConfigContext,
  { configKind: K }
>;
const span = {
  scope: "dimensionConfig",
  teaching: true,
  language: "zh",
  active: true,
  from: "2026-01-01",
  to: "2026-12-31",
} as const;
type SentAccount = NonNullable<Of<"balance">["account"]>;
const account = (purpose: SentAccount["purpose"], active = true): SentAccount => ({
  code: "1900",
  name: "Clearing",
  category: "ASSET",
  purpose,
  active,
});

const dimension: Of<"dimension"> = { ...span, configKind: "dimension", code: "DEPT", name: "部门" };
const value: Of<"value"> = {
  ...span,
  configKind: "value",
  code: "D01",
  name: "销售部",
  parent: { code: "DEPT", name: "部门", active: true },
};
const orphanValue: Of<"value"> = { ...value, parent: null };
const inactive: Of<"dimension"> = { ...dimension, active: false };

const structure: Of<"structure"> = {
  ...span,
  configKind: "structure",
  code: "1300",
  account: account("general"),
  required: ["DEPT"],
  optional: ["SITE"],
  forbidden: ["PROJ"],
  fixed: { SITE: "HQ" },
  allowed: [{ DEPT: "D01" }, { DEPT: "D02" }],
  omittedAllowed: 0,
  conditionals: [{ when: { DEPT: "D01" }, required: ["PROJ"], fixed: {} }],
  omittedConditionals: 0,
};
/** DEPT only optional; no conditional, forbidden, fixed or allowed list. */
const plainStructure: Of<"structure"> = {
  ...structure,
  required: [],
  optional: ["DEPT"],
  forbidden: [],
  fixed: {},
  allowed: [],
  conditionals: [],
};
const orphanStructure: Of<"structure"> = { ...structure, account: null };
/** Posting skips an inactive structure, default or derivation (`effective`). */
const structureOff: Of<"structure"> = { ...orphanStructure, active: false };

const ledgerDefaults: Of<"defaults"> = {
  ...span,
  configKind: "defaults",
  code: "LEDGER",
  level: "ledger",
  values: { DEPT: "D01" },
};
const accountDefaults: Of<"defaults"> = {
  ...span,
  configKind: "defaults",
  code: "1300",
  level: "account",
  account: account("general"),
  values: { DEPT: null },
};
const orphanDefaults: Of<"defaults"> = { ...accountDefaults, account: null };
const ledgerDefaultsOff: Of<"defaults"> = { ...ledgerDefaults, active: false };

const fill: Of<"derivation"> = {
  ...span,
  configKind: "derivation",
  code: "R1",
  when: { DEPT: "D01" },
  values: { SITE: "HQ" },
  mode: "fill",
};
const replace: Of<"derivation"> = { ...fill, mode: "replace" };
const always: Of<"derivation"> = { ...fill, when: {} };
const fillOff: Of<"derivation"> = { ...fill, active: false };

const balance: Of<"balance"> = {
  ...span,
  configKind: "balance",
  code: "LEDGER",
  dimension: "DEPT",
  account: account("clearing"),
};
const balanceGeneral: Of<"balance"> = { ...balance, account: account("general") };
const balanceStopped: Of<"balance"> = { ...balance, account: account("clearing", false) };
const balanceMissing: Of<"balance"> = { ...balance, account: null };
const balanceOff: Of<"balance"> = { ...balanceGeneral, active: false };
const balanceOffMissing: Of<"balance"> = { ...balanceMissing, active: false };

const key = (index: number) => `K${String(index).padStart(31, "X")}`;
const code = (index: number) => `V${String(index).padStart(39, "9")}`;
const keys = Array.from({ length: 9 }, (_, index) => key(index));
const map = Object.fromEntries(keys.map((name, index) => [name, code(index)]));
const widest: Of<"structure"> = {
  ...structure,
  required: keys,
  optional: keys,
  forbidden: keys,
  fixed: map,
  allowed: Array.from({ length: 20 }, () => map),
  omittedAllowed: 25,
  conditionals: Array.from({ length: 20 }, () => ({ when: map, required: keys, fixed: map })),
  omittedConditionals: 25,
};

export const dimensionConfigContexts = {
  dimension,
  value,
  orphanValue,
  inactive,
  structure,
  plainStructure,
  orphanStructure,
  structureOff,
  ledgerDefaults,
  accountDefaults,
  orphanDefaults,
  ledgerDefaultsOff,
  fill,
  replace,
  always,
  fillOff,
  balance,
  balanceGeneral,
  balanceStopped,
  balanceMissing,
  balanceOff,
  balanceOffMissing,
  widest,
};

export const dimensionConfigAnswerCases: readonly AnswerCase[] = Object.entries(
  dimensionConfigContexts,
).map(([name, context]) => ({ name: `AI-29 ${name}`, context }));
