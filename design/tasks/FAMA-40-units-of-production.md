# FAMA-40 FA-20 页加工作量法（S56）

- 本文设计 D1091（PO 提议，待评审）。排入 [S56](S56.md) 第 ② 项，乙线。
- 基线：main `7cf6eef`（样例 35、解读范围 52、迁移 036、首屏 151,313 B）。开工时重核“现状”，不符时以实际为准，并在 PR 正文写明。
- 只计算，不过账，不碰 OQ-08，不加迁移（D685），**不加样例、不改 FA-20 样例与 FA 走查慢测**。独立 QA：**需要**（改界面与解读上下文）。

## 来由

FAMA-38（D1086）交付了直线法、双倍余额递减法、年数总和法；工作量法是初级与 CPA 折旧章四法之一，被列为 FAMA-38“不在范围”第一条，D1085 ⑤ 延到 S56。它不按年排表，而是按工作量比例分摊，正好补上“折旧随使用量变化”的教学点。

## 现状（main `7cf6eef`，行号开工时实测）

- `core/src/contracts/fixed-asset-depreciation.ts`：四个字段 `cost`、`residualValue`、`usefulLifeYears`、`method`；`method` 取 `depreciationMethods`（`fixed-asset-depreciation-calc.ts:9`，三值）；字段规则借 FIN-1（`debtInvestmentFieldIssue`）；返回三法并排与选中方法首年分录。
- 线上 schema `fixed-asset-depreciation-schema.ts` 为 `strictObject` 四键。
- ✦ 范围 `fixedAssetDepreciation`：`ai-interpret-scopes/fixed-asset-depreciation.ts`；演示回答 `infra/src/demo-ai-fixed-asset-depreciation.ts`；`calculator-instructions.ts` 有 `fixedAssetDepreciation` 条目。
- 页面 `web/src/fixed-assets/`（`FixedAssetDepreciation.tsx`、`-field`、`-inputs`、`-result`、`-tables`、`-labels(-en)`、`.css`、`use-*`）。

## 设计（D1091）

### 输入

- `method` 增加第四值 `unitsOfProduction`。
- 新增三个字段，**仅当 `method` = `unitsOfProduction` 时显示并必填**：

| 字段 | 含义 | 规则 |
| --- | --- | --- |
| `totalUnits` | 预计总工作量 | 整数 1–999,999,999 |
| `priorUnits` | 以前各期累计工作量 | 整数 0 至 `totalUnits`；超过为 `too_large` |
| `periodUnits` | 本期工作量 | 整数 0 至 `totalUnits − priorUnits`；超过为跨字段 `too_large` |

- 其他方法下三个字段**不显示、不发送**；线上请求若在其他方法下带了这三键，为字段问题 `not_applicable`（400），不静默忽略。
- 年限仍必填：页面继续并排显示三种按年方法，便于对照。

### 计算（整数分，D11；按累计取整，与 D1086 ③ 同一原则）

D = 原值 − 净残值（分）。

- 截至上期累计折旧 `A0 = round(D × priorUnits / totalUnits)`；截至本期 `A1 = round(D × (priorUnits + periodUnits) / totalUnits)`（半分远离零）。
- **本期折旧 = A1 − A0**；本期末账面净值 = 原值 − A1；剩余可折旧额 = D − A1。
- 单位工作量折旧额 D / totalUnits **只显示**，4 位小数，标注“仅显示，不参与计算”；页面不出现“单位额 × 本期工作量”的另一种算法（S56 规则 1）。

### 分录

选中工作量法时，分录为本期折旧：借管理费用、贷累计折旧（科目沿用 D1086 ④）；本期折旧为 0 时整笔省略。

### 用例（手算核对；FA-20 样例本身不改，用例只在单测与 QA 走查中输入）

| 用例 | 原值 / 净残值 | 总 / 以前 / 本期 | 单位额（仅显示） | 本期折旧 | 累计 A1 | 说明 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 教材例 | 300,000.00 / 15,000.00 | 500,000 / 0 / 4,000 | 0.5700 | 2,280.00 | 2,280.00 | 汽车按里程 |
| 2 舍入 | 100,000.00 / 0.00 | 30,000 / 10,000 / 10,000 | 3.3333 | 33,333.34 | 66,666.67 | A0 = 33,333.33；本期不是 3.3333 × 10,000 = 33,333.00 |
| 3 用尽 | 10,000.00 / 1,000.00 | 1,000 / 900 / 100 | 9.0000 | 900.00 | 9,000.00 | 剩余可折旧额 0.00 |
| 4 本期为 0 | 同 1 | 500,000 / 0 / 0 | 0.5700 | 0.00 | 0.00 | 分录整笔省略 |
| 5 超量 | 同 3 | 1,000 / 900 / 101 | — | — | — | `periodUnits` `too_large` |
| 6 方法不符 | 同 1，`method` = `straightLine` 且带 `totalUnits` | — | — | — | — | 线上 400 `not_applicable` |
| 7 同量首期 | 同 2 | 30,000 / 0 / 10,000 | 3.3333 | 33,333.33 | 33,333.33 | 与用例 2 工作量相同而本期折旧差 0.01 |

### 论断清单（S56 规则 7）

| 论断 | 成立条件（由逐行数据判定） | 反例用例 |
| --- | --- | --- |
| 工作量用尽，累计折旧等于应计折旧总额 | `priorUnits + periodUnits = totalUnits` | 3 成立；1 不成立（不出现此句） |
| 本期不做分录 | 本期折旧 = 0 | 4 成立；1 不成立 |
| 工作量相同的各期折旧相同 | **不作为论断**：因按累计取整，可差 0.01 | 2 与 7 |

教学说明与演示回答不说“每期折旧 = 单位额 × 本期工作量”或“工作量相同则折旧相同”；演示测试对用例 2 断言不出现这类句子，而说明“按累计工作量比例取整再相减”。

### ✦ 上下文

`inputs` 原文增加三字段（仅工作量法时出现）；`result` 白名单增加 `unitsOfProduction`：`{ unitRateShown, priorAccumulated, periodDepreciation, accumulated, carryingAmount, remainingDepreciable }`，仅工作量法时出现。演示回答：工作量法分支按上表条件出句。不改面板披露（上下文仍只含页面输入与计算结果）；披露文案如实列出工作量法另发的三项工作量与本期数据（D1094）。

### 状态转换

| 状态 | 触发 | 工作量字段 | ✦ | 结果区 |
| --- | --- | --- | --- | --- |
| 按年方法 | `method` ∈ 三种 | 隐藏，值保留在本地但不发送 | 可用 | 三法并排 + 选中方法首年分录 |
| 工作量法、未填 | 切到 `unitsOfProduction` | 显示，空 | 禁用 | `required` 提示，按年并排表仍显示 |
| 工作量法、有效 | 三字段合规 | 显示 | 可用 | 三法并排 + 工作量法本期块 + 本期分录（为 0 时省略） |
| 字段问题 | 任一不合规 | 显示问题 | 禁用 | 隐藏结果 |
| 切回按年方法 | 从工作量法切走 | 隐藏 | 可用 | 回到按年视图；面板标“结果已更新，请重新解读” |

每行一个组件测试（S56 规则 5）。

## 冲突域

专属：`web/src/fixed-assets/**`、`core/src/contracts/fixed-asset-depreciation*.ts`、`ai-interpret-scopes/fixed-asset-depreciation.ts`、`infra/src/demo-ai-fixed-asset-depreciation.ts` 及其测试。**不碰**：教材目录与 FA-20 样例文件、FA 走查慢测、`ui/labels.ts`、样例与范围计数、解读注册文件。`calculator-instructions.ts` 只改 `fixedAssetDepreciation` 条目。共用（只追加）：`scripts/test-shard-weights.json`。需要碰教材共享面时停下报 PO。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 用例 1–7 逐分 / 逐码相符 | 契约单测 |
| 2 | 性质：任取合规输入，把总工作量切成任意多期依次计算，各期之和恰等于 D | 性质测试 |
| 3 | 既有三法输出与既有测试不变（回归）；FA-20 样例与 FA 走查慢测文件无改动 | 既有单测与慢测原样通过；diff |
| 4 | ✦ 白名单逐键断言；按年方法下上下文无工作量键 | 服务端单测 |
| 5 | 中英双语、红绿主题、键盘；390 px 真实 Chrome 实测几何：词与金额不跨行、页面无横向溢出（S56 规则 3） | 真实浏览器慢测 |
| 6 | 首屏 ±0；`FixedAssetDepreciation` 路由与 chunk 各 ≤ +1,720 B（D1098）；面板 ≤ +200 B；其余 ±0（D1094） | bundle-measure |
| 7 | 论断清单逐条由数据判定；用例 2 下演示回答不出现“单位额 × 本期工作量”或“同量同额”（S56 规则 7） | 演示测试 |
| 8 | 请求评审时 PR 正文已附最终 head 的 Linux bundle 原始数据链接（S56 规则 8） | PR 正文 |
| 9 | 合并前在最终 head 手动触发 Full 并全绿（D1085 ⑥） | Full run 链接 |
| 10 | 独立 QA 本人在真实 Windows Chrome 走查用例 1、2、4 与状态表（D1084） | QA 回执 |

## 性能、可读性、R3

- O(1)。可读性：见 [S56 可读性](S56.md#可读性三份任务书共同要求)。
- R3：需要。迁移：无。

## 不在范围

按月计提与年中取得；工作量按非整数计量；多期工作量逐期表；会计估计变更；折旧过账（OQ-08）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1091 | FAMA-40 设计：<br>① FA-20 页 `method` 加 `unitsOfProduction`，不加样例、不改 FA-20 样例与走查；<br>② 三个整数字段仅工作量法时显示并必填，其他方法下线上带键为 `not_applicable`；<br>③ 本期折旧 = 累计取整之差，单位额只显示 4 位小数；<br>④ 本期为 0 省略分录；<br>⑤ ✦ 白名单增 `unitsOfProduction` 子对象；“同量同额”不作论断（用例 2 与 7）；<br>⑥ 首屏 ±0、路由与 chunk 各 ≤ +1,536 B；<br>⑦ 带状态转换表与 S56 规则 1–8 | 产品 / 设计（PO 提议） | [S56](S56.md) D1089；D1086；D1085 ⑤ |
| D1094 | 补充 D1091：评审发现面板披露未列工作量法另发的字段、切回按年未标“结果已更新”。<br>① 披露如实列出三项工作量与本期六项数据，不偏离 D1086 逐字段一致；<br>② 切回按年保留面板并标“结果已更新，请重新解读”（AI-26 先例，页面侧，不改共用面板）；<br>③ 预算改为：面板 route / chunk ≤ +200 B，`FixedAssetDepreciation` 路由与 chunk 各 ≤ +1,700 B，首屏仍 ±0，其余 ±0 | 预算 / 设计（TL 决定） | #842 评审与 QA；D1091；D1086；D1089 |
| D1098 | 补充 D1094：第二轮评审要求成功重发后清除“结果已更新”、失败保留（页面侧，不改共用面板；第三轮评审后改由重发成功的回答到达驱动：共用面板已有的 `aria-busy` 结束时其中有回答 `article` 即清除，不依赖 FOCUS-03 聚焦或焦点位置）。<br>① `FixedAssetDepreciation` 路由与 chunk 各放宽到 ≤ +1,720 B，其余预算不变；<br>② 本 PR 最后一次放宽，不再删类型过滤或缩减标签文字 | 预算（TL 决定） | #842 第二轮评审与 QA；D1094；D1091 |
