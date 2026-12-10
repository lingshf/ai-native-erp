import {
  type Account,
  type DimensionConfig,
  type DimensionMap,
  DomainError,
} from "@erp/core/domain";
import type { MasterDataRepository } from "../master-data.ts";
import { required } from "../trade-item-detail.ts";
import type { AiInterpretRequest } from "./index.ts";

/** AI-29 (D1121 ③): at most this many `allowed` combinations and `conditionals` each are sent. */
export const DIMENSION_CONFIG_MAX_LISTED = 20;

type ConfigKind = DimensionConfig["kind"];
const configKinds: readonly string[] = [
  "dimension",
  "value",
  "defaults",
  "derivation",
  "structure",
  "balance",
] satisfies readonly ConfigKind[];

/** A related account as sent: its own master data only, null when it does not exist. */
export type DimensionConfigAccount = Pick<
  Account,
  "code" | "name" | "category" | "purpose" | "active"
> | null;
type Conditional = Extract<DimensionConfig, { kind: "structure" }>["conditionals"][number];

/**
 * AI-29 `dimensionConfig` (D1121 ③): the only keys sent — the row's own rule, never its revision,
 * the company's name, a balance or a voucher. Dimensions and values a rule names are sent as codes.
 * The §3 key `scope` of a defaults row is `level` here, because `scope` names the context's kind.
 */
export type DimensionConfigContext = {
  readonly scope: "dimensionConfig";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly code: string;
  readonly active: boolean;
  readonly from: string;
  readonly to: string;
} & (
  | { readonly configKind: "dimension"; readonly name: string }
  | {
      readonly configKind: "value";
      readonly name: string;
      readonly parent: {
        readonly code: string;
        readonly name: string;
        readonly active: boolean;
      } | null;
    }
  | {
      readonly configKind: "structure";
      readonly account: DimensionConfigAccount;
      readonly required: readonly string[];
      readonly optional: readonly string[];
      readonly forbidden: readonly string[];
      readonly fixed: DimensionMap;
      /** The first 20; `omittedAllowed` counts the rest. */
      readonly allowed: readonly DimensionMap[];
      readonly omittedAllowed: number;
      /** The first 20; `omittedConditionals` counts the rest. */
      readonly conditionals: readonly Conditional[];
      readonly omittedConditionals: number;
    }
  | { readonly configKind: "defaults"; readonly level: "ledger"; readonly values: DimensionMap }
  | {
      readonly configKind: "defaults";
      readonly level: "account";
      readonly account: DimensionConfigAccount;
      readonly values: DimensionMap;
    }
  | {
      readonly configKind: "derivation";
      readonly when: DimensionMap;
      readonly values: DimensionMap;
      readonly mode: "fill" | "replace";
    }
  | {
      readonly configKind: "balance";
      readonly dimension: string;
      readonly account: DimensionConfigAccount;
    }
);
export interface DimensionConfigScope {
  readonly kind: "dimensionConfig";
  readonly configKind: ConfigKind;
  readonly code: string;
  readonly dimension?: string;
  readonly revision: number;
}

/** The service's own guard; the route's contract also holds `code` to the kind's code rule. */
export function acceptsDimensionConfig({ scope }: AiInterpretRequest): boolean {
  return (
    scope.kind === "dimensionConfig" &&
    configKinds.includes(scope.configKind) &&
    typeof scope.code === "string" &&
    scope.code.length > 0 &&
    scope.code.length <= 40 &&
    (scope.configKind === "value") === (typeof scope.dimension === "string") &&
    Number.isSafeInteger(scope.revision) &&
    scope.revision >= 1
  );
}

function sentAccount(account: Account | null): DimensionConfigAccount {
  return (
    account && {
      code: account.code,
      name: account.name,
      category: account.category,
      purpose: account.purpose,
      active: account.active,
    }
  );
}

function listed<T>(items: readonly T[]) {
  const shown = items.slice(0, DIMENSION_CONFIG_MAX_LISTED);
  return { shown, omitted: items.length - shown.length };
}

/** The row's kind-specific keys, reading at most one related row: a parent or an account (§2). */
async function ruleOf(repo: MasterDataRepository, company: string, row: DimensionConfig) {
  switch (row.kind) {
    case "dimension":
      return { configKind: row.kind, name: row.name } as const;
    case "value": {
      const parent = await repo.dimension(company, "dimension", row.dimension);
      const named = parent?.kind === "dimension" ? parent : null;
      return {
        configKind: row.kind,
        name: row.name,
        parent: named && { code: named.code, name: named.name, active: named.active },
      } as const;
    }
    case "structure": {
      const allowed = listed(row.allowed);
      const conditionals = listed(row.conditionals);
      return {
        configKind: row.kind,
        account: sentAccount(await repo.account(company, row.code)),
        required: row.required,
        optional: row.optional,
        forbidden: row.forbidden,
        fixed: row.fixed,
        allowed: allowed.shown,
        omittedAllowed: allowed.omitted,
        conditionals: conditionals.shown,
        omittedConditionals: conditionals.omitted,
      } as const;
    }
    case "defaults":
      return row.code === "LEDGER"
        ? ({ configKind: row.kind, level: "ledger", values: row.values } as const)
        : ({
            configKind: row.kind,
            level: "account",
            account: sentAccount(await repo.account(company, row.code)),
            values: row.values,
          } as const);
    case "derivation":
      return { configKind: row.kind, when: row.when, values: row.values, mode: row.mode } as const;
    case "balance":
      return {
        configKind: row.kind,
        dimension: row.dimension,
        account: sentAccount(await repo.account(company, row.account)),
      } as const;
  }
}

/**
 * One configuration row on the interpretation's single read (D1121 ②): the company, the row, then
 * at most one related row — 2 or 3 primary-key reads. An unknown company or row is 404 and another
 * revision 409, both before the related row is read. Read only; no new query.
 */
export async function readDimensionConfigContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<DimensionConfigContext> {
  if (input.scope.kind !== "dimensionConfig") throw new TypeError("dimensionConfig scope expected");
  const { company, teaching, language, scope } = input;
  required(await repo.company(company));
  const row = required(
    await repo.dimension(company, scope.configKind, scope.code, scope.dimension),
  );
  if (row.revision !== scope.revision) throw new DomainError("CONFLICT");
  const { code, active, from, to } = row;
  const shared = { scope: "dimensionConfig", teaching, language, code, active, from, to } as const;
  return { ...shared, ...(await ruleOf(repo, company, row)) };
}

/** D1121 ④: the posting semantics the answer may claim, as `core/src/domain/dimension*.ts` applies them. */
export const dimensionConfigInstructions = [
  "Interpret one dimension configuration row in `context`, in plain text only: first what the row",
  "is, then what it does when a voucher posts, then its date range `from` to `to` and whether it",
  "is active. The context has no current date: never say it is in effect now or has expired.",
  "Posting applies, in order: ledger defaults, the account's defaults, master data, the voucher",
  "header, the line's own values, derivations; an active structure whose range holds the posting",
  "date applies last. A later source overrides an earlier one.",
  "Defaults, derivations and structures take part only while active and the posting date is in",
  "their range: for an inactive row, describe its settings and say posting does not apply it,",
  "never what it would require, forbid, fix, fill, override or conflict with.",
  "A `fill` derivation only adds dimensions not yet present; a present key is kept even when its",
  "value is an explicit null. A `replace` derivation overwrites.",
  "A structure's `fixed` value overrides values from defaults, master data, the header and",
  "derivations; only a different value typed on the voucher line itself (an explicit null too)",
  "is a conflict. Never say the fixed value overrides the line's own value, and never say a",
  "header or any other source conflicts. `required` (and the `required` of a conditional whose",
  "`when` matches) must end non-empty; `forbidden` must be absent; a non-empty `allowed` lists the",
  "only combinations, `omittedAllowed` more not shown, and `omittedConditionals` likewise.",
  "A balance rule applies only when active and the posting date is in its range: then every line",
  "must carry the dimension, and only values whose net amount is not zero get a balancing line to",
  "the clearing `account`; that account must exist, be active and have purpose clearing, else the",
  "posting fails with a reference error. An inactive rule generates nothing and checks no account.",
  "A null `account` or `parent` means it does not exist.",
].join(" ");

/** AI-29 (D1121): the registry entry; the listed combinations and conditionals count as rows. */
export const dimensionConfigScope = {
  accepts: acceptsDimensionConfig,
  read: readDimensionConfigContext,
  rows: (context: { readonly scope: string }) => {
    if (context.scope !== "dimensionConfig") return 0;
    const config = context as DimensionConfigContext;
    return config.configKind === "structure"
      ? config.allowed.length + config.conditionals.length
      : 0;
  },
  maxRows: 2 * DIMENSION_CONFIG_MAX_LISTED,
};
