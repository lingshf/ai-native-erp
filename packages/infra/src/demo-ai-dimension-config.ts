import type { DimensionConfigContext } from "@erp/core/application";
import type { DimensionMap } from "@erp/core/domain";
import { dayInWords } from "./demo-ai-day.ts";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Words = (typeof words)[DemoLanguage];
type Of<K extends DimensionConfigContext["configKind"]> = Extract<
  DimensionConfigContext,
  { configKind: K }
>;

/** A list names codes up to this width (at least one), then counts the rest, so every answer fits D990. */
const LIST_WIDTH = 40;

// AI-29 (D1121 ④): what the row is, then what it does when a voucher posts, then its date range.
// Every claim follows from this row's data and the posting rules of core/src/domain/dimension*.ts:
// a fixed value conflicts only with the line's own value, `fill` keeps a present key, and a
// structure, default, derivation or balance rule is only described as applying while active
// (and then within its range). The context has no date, so no claim says the row is in effect now.
const words = {
  zh: {
    day: (date: string) => dayInWords(date, "zh"),
    intro: "演示解读：这是演示模式的模板，只把这一行配置填进来，不是真实分析。",
    list: "、",
    more: (count: number) => ` 等 ${count} 个`,
    empty: "空",
    dimension: (code: string, name: string) =>
      `这是维度 ${code} ${name}，凭证行可以在这个维度上取值。`,
    value: (code: string, name: string, parent: string) =>
      `这是维度 ${parent} 下的值 ${code} ${name}。`,
    noParent: (code: string, name: string) => `这是维度值 ${code} ${name}，它的所属维度不存在。`,
    structure: (account: string) => `这是科目 ${account} 的维度结构。`,
    required: (account: string, dims: string) => `过账到科目 ${account} 时必须带维度 ${dims}。`,
    optional: (dims: string) => `维度 ${dims} 可选。`,
    conditional: (when: string, dims: string, count: number) =>
      `当 ${when} 时还必须带 ${dims}（共 ${count} 条条件规则）。`,
    forbidden: (dims: string) => `不得带维度 ${dims}。`,
    fixed: (pairs: string) =>
      `固定为 ${pairs}：默认值、主数据、凭证头与派生给出的值都会被固定值覆盖；凭证行上手填了别的值（包括明确填空）会报冲突。`,
    allowed: (count: number) => `只允许列出的 ${count} 种组合。`,
    ledgerDefaults: (pairs: string) => `这是账簿级默认值 ${pairs}。`,
    ledgerEffect: "凭证行先取这些值，科目默认及之后的来源可以覆盖它们。",
    accountDefaults: (account: string, pairs: string) => `这是科目 ${account} 的默认值 ${pairs}。`,
    derivationName: (code: string) => `这是派生规则 ${code}。`,
    derivation: (when: string, values: string) => `当 ${when} 时设定 ${values}。`,
    always: "任何凭证行",
    fill: "只填尚未出现的维度；已出现的（即使明确为空）不改。",
    replace: "覆盖已有值。",
    balance: (dim: string, account: string, from: string, to: string) =>
      `这是维度 ${dim} 的平衡规则。规则启用且过账日在 ${from} 至 ${to} 之间时，按维度 ${dim} 的每个值汇总净额，只对净额不为零的值生成到清算科目 ${account} 的平衡行；每行都须带 ${dim}。`,
    balanceOff: (dim: string) => `这是维度 ${dim} 的平衡规则，已停用，不生成平衡行。`,
    clearing: "（缺失）",
    noClearing: "清算科目不存在。",
    clearingError: "规则适用时过账会报引用错误。",
    badClearing: (account: string) =>
      `科目 ${account} 不是启用的清算科目，规则适用时过账会报引用错误。`,
    noAccount: (account: string) => `科目 ${account} 不存在。`,
    range: (from: string, to: string) => `生效区间 ${from} 至 ${to}。`,
    inRange: "生效期内：",
    off: "已停用，过账时不应用这一行。",
    inactive: "已停用。",
    principles:
      "会计原理：过账时维度依次取自账簿默认、科目默认、主数据、凭证头、凭证行与派生规则，后者覆盖前者；科目结构最后检查必填、禁用与允许的组合。平衡规则让每个维度值自身借贷相抵，按维度出的报表才能各自平衡。",
  },
  en: {
    day: (date: string) => dayInWords(date, "en"),
    intro: "Demo interpretation: a template filled with this row, not a real analysis. ",
    list: ", ",
    more: (count: number) => ` and ${count} more`,
    empty: "empty",
    dimension: (code: string, name: string) =>
      `This is dimension ${code} ${name}; voucher lines can take values in it. `,
    value: (code: string, name: string, parent: string) =>
      `This is value ${code} ${name} of dimension ${parent}. `,
    noParent: (code: string, name: string) =>
      `This is dimension value ${code} ${name}; its dimension does not exist. `,
    structure: (account: string) => `This is the dimension structure of account ${account}. `,
    required: (account: string, dims: string) =>
      `Posting to account ${account} must carry ${dims}. `,
    optional: (dims: string) => `Optional: ${dims}. `,
    conditional: (when: string, dims: string, count: number) =>
      `When ${when}, it must also carry ${dims} (${count === 1 ? "the only conditional rule" : `1 of ${count} conditional rules`}). `,
    forbidden: (dims: string) => `It must not carry ${dims}. `,
    fixed: (pairs: string) =>
      `Fixed to ${pairs}: overrides defaults, master data, the header and derivations; a different value typed on the line itself (even empty) is a conflict. `,
    allowed: (count: number) => `Only the ${count} listed combinations are allowed. `,
    ledgerDefaults: (pairs: string) => `These are the ledger-level defaults ${pairs}. `,
    ledgerEffect:
      "Lines start from these values; account defaults and later sources can override them. ",
    accountDefaults: (account: string, pairs: string) =>
      `These are the defaults of account ${account}: ${pairs}. `,
    derivationName: (code: string) => `This is derivation rule ${code}. `,
    derivation: (when: string, values: string) => `When ${when}, it sets ${values}. `,
    always: "any voucher line",
    fill: "It only fills dimensions not yet present; a present one (even explicitly empty) is kept. ",
    replace: "It overwrites existing values. ",
    balance: (dim: string, account: string, from: string, to: string) =>
      `This is the balancing rule of dimension ${dim}. While the rule is active and the posting date is between ${from} and ${to}, net amounts are summed per value of ${dim}, and only values whose net amount is not zero get a balancing line to clearing account ${account}; every line must carry ${dim}. `,
    balanceOff: (dim: string) =>
      `This is the balancing rule of dimension ${dim}; it is inactive, so no balancing lines are generated. `,
    clearing: "(missing)",
    noClearing: "The clearing account does not exist. ",
    clearingError: "Posting will fail with a reference error when the rule applies. ",
    badClearing: (account: string) =>
      `Account ${account} is not an active clearing account, so posting will fail with a reference error when the rule applies. `,
    noAccount: (account: string) => `Account ${account} does not exist. `,
    range: (from: string, to: string) => `Its date range is ${from} to ${to}. `,
    inRange: "Within its date range: ",
    off: "It is inactive, so posting does not apply this row. ",
    inactive: "It is inactive. ",
    principles:
      "Accounting principles: each posting source overrides the one before (ledger defaults, account defaults, master data, voucher header, line, derivations), and the account's structure checks last. A balancing rule nets each dimension value to zero, so reports by dimension balance.",
  },
} as const;

function named(codes: readonly string[], w: Words) {
  let count = Math.min(codes.length, 1);
  while (count < codes.length && codes.slice(0, count + 1).join(w.list).length <= LIST_WIDTH)
    count += 1;
  const shown = codes.slice(0, count).join(w.list);
  return count < codes.length ? shown + w.more(codes.length - count) : shown;
}

function pairs(map: DimensionMap, w: Words) {
  return named(
    Object.entries(map).map(([key, value]) => `${key}=${value ?? w.empty}`),
    w,
  );
}

function structureEffect(c: Of<"structure">, w: Words) {
  const first = c.conditionals.find((rule) => rule.required.length);
  const conditionals = c.conditionals.length + c.omittedConditionals;
  const allowed = c.allowed.length + c.omittedAllowed;
  return [
    c.required.length ? w.required(c.code, named(c.required, w)) : "",
    c.optional.length ? w.optional(named(c.optional, w)) : "",
    first ? w.conditional(pairs(first.when, w), named(first.required, w), conditionals) : "",
    c.forbidden.length ? w.forbidden(named(c.forbidden, w)) : "",
    Object.keys(c.fixed).length ? w.fixed(pairs(c.fixed, w)) : "",
    allowed ? w.allowed(allowed) : "",
  ].join("");
}

/** Only an applying (active) rule checks its clearing account (D1121 ④). */
function balanceText(c: Of<"balance">, w: Words) {
  const { account } = c;
  if (!c.active) return w.balanceOff(c.dimension) + (account ? "" : w.noClearing);
  const head = w.balance(c.dimension, account?.code ?? w.clearing, w.day(c.from), w.day(c.to));
  if (!account) return head + w.noClearing + w.clearingError;
  const valid = account.active && account.purpose === "clearing";
  return head + (valid ? "" : w.badClearing(account.code));
}

type Gated = Of<"structure"> | Of<"defaults"> | Of<"derivation">;

/** An account-bound row whose account no longer exists says so (`account` is null). */
function missing(c: { readonly code: string; readonly account: object | null }, w: Words) {
  return c.account ? "" : w.noAccount(c.code);
}

/** What the row is, and what posting does with it — which only an active row in range takes part in. */
function gatedParts(c: Gated, w: Words): [identity: string, effect: string] {
  switch (c.configKind) {
    case "structure":
      return [w.structure(c.code) + missing(c, w), structureEffect(c, w)];
    case "defaults":
      return c.level === "ledger"
        ? [w.ledgerDefaults(pairs(c.values, w)), w.ledgerEffect]
        : [w.accountDefaults(c.code, pairs(c.values, w)) + missing(c, w), ""];
    case "derivation": {
      const when = Object.keys(c.when).length ? pairs(c.when, w) : w.always;
      return [w.derivationName(c.code), w.derivation(when, pairs(c.values, w)) + w[c.mode]];
    }
  }
}

/** Posting skips an inactive structure, default or derivation (`effective`, core/src/domain/dimension*.ts). */
function gatedText(c: Gated, w: Words) {
  const [identity, effect] = gatedParts(c, w);
  if (!c.active) return identity + w.off;
  return identity + (effect ? w.inRange + effect : "");
}

function ruleText(c: DimensionConfigContext, w: Words) {
  switch (c.configKind) {
    case "dimension":
      return w.dimension(c.code, c.name);
    case "value":
      return c.parent
        ? w.value(c.code, c.name, `${c.parent.code} ${c.parent.name}`)
        : w.noParent(c.code, c.name);
    case "balance":
      return balanceText(c, w);
    default:
      return gatedText(c, w);
  }
}

/** Rows whose inactive state ruleText has not already stated. */
const plainKinds = new Set<DimensionConfigContext["configKind"]>(["dimension", "value"]);

function text(c: DimensionConfigContext, w: Words) {
  const inactive = c.active || !plainKinds.has(c.configKind) ? "" : w.inactive;
  return [w.intro, ruleText(c, w), w.range(w.day(c.from), w.day(c.to)), inactive].join("").trim();
}

export function demoDimensionConfig(context: DimensionConfigContext): Script {
  return {
    zh: { text: text(context, words.zh), principles: words.zh.principles },
    en: { text: text(context, words.en), principles: words.en.principles },
  };
}
