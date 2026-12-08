// REFAC-47 (D1066): the financial dimensions page text, moved out of the entry chunk.
// The keys the sidebar and other routes use stay in ui/dimension-labels.ts and are reached
// through the shared-label fallback.
import type { Language } from "../ui/index.ts";
import { type RouteText, routeText } from "../ui/route-text.ts";

const dimensionTextZh = {
  "dim.description": "配置维度、维度值、科目维度结构、默认值、派生规则与平衡维度。",
  "dim.editor": "配置详情",
  "dim.teaching": "维度配置按生效日期区间生效；保存使用版本比较，冲突时不自动覆盖。",
  "dim.kind": "配置类型",
  "dim.dimension": "维度",
  "dim.value": "维度值",
  "dim.defaults": "默认值",
  "dim.derivation": "派生规则",
  "dim.structure": "科目维度结构",
  "dim.balance": "平衡维度",
  "dim.code": "代码（结构填科目；账套默认填 LEDGER）",
  "dim.identifier": "代码",
  "dim.empty": "尚无此类配置。",
  "dim.name": "名称",
  "dim.from": "生效日期",
  "dim.to": "失效日期",
  "dim.account": "清算科目",
  "dim.required": "必填维度（逗号分隔）",
  "dim.optional": "可选维度（逗号分隔）",
  "dim.forbidden": "禁止维度（逗号分隔，包含显式空值）",
  "dim.values": "默认/派生值（JSON对象）",
  "dim.when": "匹配条件（JSON对象）",
  "dim.fixed": "固定值（JSON对象）",
  "dim.allowed": "允许组合（JSON数组）",
  "dim.conditionals": "条件约束（JSON数组）",
  "dim.mode": "派生写入方式",
  "dim.choose": "请选择（必选）",
  "dim.fill": "仅填未提供值 fill",
  "dim.replace": "替换 replace",
  "dim.allowedHint": "允许组合只约束列出的维度；未列出的维度不限制。必填/禁止与固定值仍独立校验。",
  "dim.jsonHint":
    "JSON对象的键为维度代码，值为维度值代码；null 表示显式清空，fill 不覆盖它。条件数组项包含 when、required、fixed。",
  "dim.new": "新建配置",
  "dim.edit": "编辑配置",
  "dim.parent": "所属维度",
  "dim.emptyParent": "请先选择所属维度。",
  "dim.issue.shape": "请核对标记字段的格式、代码、JSON类型或数量上限。",
  "dim.issue.reference": "引用不存在、已停用或不在有效期；请核对所属公司、维度/值和清算科目。",
  "dim.issue.window": "请输入有效日期，结束日期不得早于开始日期。",
  "dim.issue.duplicate": "此列表或组合包含重复项，或必填/可选/禁止维度重叠；请删除重复项。",
  "dim.issue.cycle": "派生或条件固定值存在循环；请移除形成循环的依赖。",
  "dim.issue.conflict": "同时生效的规则写入不同值，或显式输入与固定值冲突；请调整规则。",
  "dim.issue.required": "缺少必填值；请选择明确的非空值。",
  "dim.issue.forbidden": "此维度被禁止；请移除该键，包括显式空值，或调整结构。",
  "dim.issue.combination": "组合不符合允许条件；请核对组合的键和值。",
  "dim.issue.balance": "业务借贷须先平衡，金额须为安全整数；不能用平衡维度掩盖不平衡。",
} as const;
const dimensionTextEn = {
  "dim.description":
    "Configure dimensions, values, account structures, defaults, derivation rules and balancing dimensions.",
  "dim.editor": "Configuration details",
  "dim.teaching":
    "Dimension configurations apply within their effective date range. Saves compare revisions and never overwrite conflicts.",
  "dim.kind": "Configuration type",
  "dim.dimension": "Dimension",
  "dim.value": "Dimension value",
  "dim.defaults": "Defaults",
  "dim.derivation": "Derivation",
  "dim.structure": "Account dimension structure",
  "dim.balance": "Balancing dimension",
  "dim.code": "Code (account for structures; LEDGER for ledger defaults)",
  "dim.identifier": "Code",
  "dim.empty": "No configurations yet.",
  "dim.name": "Name",
  "dim.from": "Effective from",
  "dim.to": "Effective through",
  "dim.account": "Clearing account",
  "dim.required": "Required dimensions (comma-separated)",
  "dim.optional": "Optional dimensions (comma-separated)",
  "dim.forbidden": "Forbidden dimensions (comma-separated, including explicit null)",
  "dim.values": "Default/derived values (JSON object)",
  "dim.when": "Conditions (JSON object)",
  "dim.fixed": "Fixed values (JSON object)",
  "dim.allowed": "Allowed combinations (JSON array)",
  "dim.conditionals": "Conditional constraints (JSON array)",
  "dim.mode": "Derivation write mode",
  "dim.choose": "Choose explicitly (required)",
  "dim.fill": "Fill only missing keys",
  "dim.replace": "Replace",
  "dim.allowedHint":
    "Allowed combinations constrain only listed dimensions; unlisted dimensions are unrestricted. Required, forbidden and fixed constraints still apply.",
  "dim.jsonHint":
    "JSON objects map dimension codes to value codes. Null explicitly clears a value; fill preserves it. Conditional items contain when, required and fixed.",
  "dim.new": "New configuration",
  "dim.edit": "Edit configuration",
  "dim.parent": "Parent dimension",
  "dim.emptyParent": "Choose a parent dimension first.",
  "dim.issue.shape": "Check the marked field's format, code, JSON type or size limit.",
  "dim.issue.reference":
    "A reference is missing, inactive or outside its dates. Check the company, dimension/value and clearing account.",
  "dim.issue.window": "Enter valid dates; the end must not precede the start.",
  "dim.issue.duplicate":
    "Remove duplicate lists/combinations or overlapping required, optional and forbidden dimensions.",
  "dim.issue.cycle":
    "A derivation or conditional fixed-value cycle exists. Remove the cyclic dependency.",
  "dim.issue.conflict":
    "Effective rules assign different values, or explicit input conflicts with a fixed value. Adjust the rules.",
  "dim.issue.required": "A required value is missing. Choose an explicit non-null value.",
  "dim.issue.forbidden":
    "This dimension is forbidden. Remove the key, including explicit null, or change the structure.",
  "dim.issue.combination":
    "The combination violates the allowed conditions. Check its keys and values.",
  "dim.issue.balance":
    "Business debits and credits must balance first and use safe integer amounts; dimension balancing cannot hide an imbalance.",
} as const satisfies Record<keyof typeof dimensionTextZh, string>;

export type DimensionTextKey = keyof typeof dimensionTextZh;
export type DimensionText = RouteText<DimensionTextKey>;
export const dimensionTextResources = { zh: dimensionTextZh, en: dimensionTextEn } as const;

/** The financial dimensions page text in `language`, falling back to the shared labels. */
export function dimensionText(language: Language): DimensionText {
  return routeText(dimensionTextResources, language);
}
