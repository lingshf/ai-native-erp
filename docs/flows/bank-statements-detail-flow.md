# 银行对账单流程图：细节（FG-26，v0.43.0 候选）

总图见[银行对账单：总图](bank-statements-flow.md)。以下各图的文字与错误码取自代码（`bank-labels.ts`、`bank-closing-labels.ts`、契约与服务）和任务书 FG26；不一致时以代码和测试为准。

## 登记银行账户

```mermaid
flowchart TD
  A[登记银行账户] --> B{总账科目合规?}
  B -- 否 --> C["account_not_cash / account_inactive / account_purpose"]
  B -- 是 --> D{公司币种小数位 2?}
  D -- 否 --> E[currency_scale 不支持]
  D -- 是 --> F{科目已被登记?}
  F -- 是 --> G["409 account_taken"]
  F -- 否 --> H[登记成功 不可改 不可删]
```

科目须是资产类、报表分组为现金、用途为一般、未停用的科目。

## 导入：预览与确认

```mermaid
flowchart TD
  A[选账户 填对账单号与起止日] --> B[填期初 期末 粘贴 CSV]
  B --> C[预览]
  C --> D{整文件合规?}
  D -- 否 --> E[无法导入 请改正以下问题]
  D -- 是 --> F{期初接上上一张?}
  F -- 否 --> G["opening_mismatch / statement_gap / statement_overlap"]
  F -- 是 --> H{期末 等于 期初 加流水?}
  H -- 否 --> I[balance_mismatch]
  H -- 是 --> J[确认导入]
```

CSV v1：UTF-8（去掉 BOM），`date,amount,reference,description,bank_ref` 五列，1–2,000 行，不超过 400,000 字节，`bank_ref` 在文件内唯一。其它拒绝原因：`duplicate_file`（同一规范文本的 SHA-256 已导入）、`duplicate_number`、`duplicate_bank_ref`、`line_count`、`too_large`、`amount_total`；请求体超过 1 MiB 返回 413 `PAYLOAD_TOO_LARGE`。

## 自动匹配与手动匹配

```mermaid
flowchart TD
  A[自动匹配] --> B[第 1 轮 参考号]
  B --> C[第 2 轮 金额加日期 ±3 天]
  C --> D{两端都唯一?}
  D -- 是 --> E[已匹配 自动匹配]
  D -- 否 --> F[有歧义 争用 无候选]
  F --> G[选择凭证 看候选]
  G --> H{金额完全相等?}
  H -- 否 --> I[amount_mismatch]
  H -- 是 --> J{相差超过 3 天?}
  J -- 是 --> K[须勾选确认跨期]
  J -- 否 --> L[确认匹配]
  K --> L
```

匹配一对一，不做一对多或多对一；匹配不产生分录。候选每页 100 行。取消匹配：由调整或更正产生的匹配不能直接取消（`reverse_required`），先冲销调整。

## 调整、更正与冲销

```mermaid
flowchart TD
  A[无候选的行] --> B{差额类型}
  B -- 手续费 利息 其他 --> C[调整 选对方科目]
  B -- 与凭证差 1 分 --> D[更正 选凭证]
  C --> E[预览 分录]
  D --> E
  E --> F[批准过账]
  F --> G["BANK 凭证 行转为已匹配"]
  G --> H[冲销调整 预览冲销日期]
  H --> I[批准 生成冲销凭证]
```

对方科目被拒绝的原因：`counter_inactive`、`counter_manual`、`counter_control`、`counter_self`、`counter_kind`；更正只接受 1 分的差额（`correction_amount`）。预览之后数据有变则 `stale`，须重新预览；未批准不过账（`approval_required`）。过账日期取该行日期；该日所在期间已关则取之后最早开放期间的第 1 天，找不到开放期间则拒绝（`period_closed`，已关期间不会被重开）。跨期超过 3 天须勾选。凭证的来源标记为 `BANK:<对账单 id>:<行号>:adj` 或 `:corr`，冲销为 `:rev`，同一行多次时带序号（D1194）。

## 对账汇总、完成与重新打开

```mermaid
flowchart TD
  A[点 完成对账] --> B{更早的未作废对账单都已完成?}
  B -- 否 --> C[previous_open]
  B -- 是 --> D{更早的对账单有失效的行?}
  D -- 是 --> E[previous_invalid]
  D -- 否 --> F{本单有未处理的行?}
  F -- 是 --> G[unmatched_lines]
  F -- 否 --> H{金额在可计算范围内?}
  H -- 否 --> I[amount_range]
  H -- 是 --> J{差额为 0?}
  J -- 否 --> K[reconcile_difference]
  J -- 是 --> L[完成对账 存快照]
  L --> M[重新打开 须写原因 1 到 200 字]
```

重新打开只对该账户最新的已完成对账单可用，否则 `reopen_not_latest`。页面写明：B_end 是银行科目在截止日的总账余额；T_out 是尚未出现在任何流水行上的凭证；T_ahead 是已与本单匹配、但过账日期晚于截止日的凭证；差额 = 期末余额 − (B_end − T_out + T_ahead)。完成对账时先查更早的对账单，再查本单未处理的行，最后才算金额与差额。

## ✦ 解读对账单

```mermaid
flowchart TD
  A[详情页 点 解读对账单] --> B{对账单已作废?}
  B -- 是 --> C[404 不调用模型]
  B -- 否 --> D[打开面板 不发送]
  D --> E[点发送 只发对账单 id]
  E --> F[服务端读库重算汇总]
  F --> G[只送状态 计数 与汇总数字]
  G --> H[演示 AI 回答]
```

出站内容只有状态、各类行数、期初期末、收入支出合计与汇总数字；不含账户名与科目、对账单号、行的参考号与描述、凭证号、往来单位。
